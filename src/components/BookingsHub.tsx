import {
  Calendar,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  MessageCircle,
  QrCode,
  RefreshCw,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { BUSINESS, upiPayUri, whatsappHref } from '../config/business';
import { formatINR, TIME_SLOTS } from '../data/catalog';
import { TIP_OPTIONS } from '../lib/pricing';
import { canModifyBooking, getUpcomingDates, hasSlotStarted } from '../lib/schedule';
import { isValidUtr } from '../lib/validation';
import type { AvailabilityMap, BookingRecord, SettlementMode } from '../types/booking';
import { Modal } from './Modal';
import { AnimatePresence, cta, EASE_OUT, interactive, motion, Reveal, SegmentedTabs, Spinner, tap, Tile } from './motion';
import { UpiQrCode } from './UpiQrCode';

interface BookingsHubProps {
  bookings: BookingRecord[];
  availability: AvailabilityMap | null;
  latestBookingId: string | null;
  onReportPayment: (
    bookingId: string,
    payload: { mode: SettlementMode; tipAmount: number; utr: string }
  ) => Promise<void>;
  onRescheduleBooking: (bookingId: string, dateIso: string, slotId: string) => Promise<void>;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onForgetBooking: (bookingId: string) => void;
  onBookNewClick: () => void;
}

type FilterTab = 'all' | 'upcoming' | 'done';

const isUpcoming = (b: BookingRecord) => b.status === 'confirmed' && !hasSlotStarted(b.dateIso, b.slotId);
const canChange = (b: BookingRecord) =>
  b.status === 'confirmed' && b.paymentStatus === 'due' && canModifyBooking(b.dateIso, b.slotId);

function statusLabel(b: BookingRecord): string {
  if (b.status === 'cancelled') return 'Cancelled · Slot Released';
  if (b.paymentStatus === 'paid') {
    return `Paid · Confirmed by Amardeep (${b.settlementMode === 'cash' ? 'Cash' : 'UPI'})`;
  }
  if (b.paymentStatus === 'reported') return 'Payment recorded · Awaiting confirmation';
  if (hasSlotStarted(b.dateIso, b.slotId)) return 'Visit due / in progress · Pay after service';
  return 'Confirmed · Pay after service';
}

function bookingSummaryText(b: BookingRecord): string {
  return [
    `New booking ${b.id}`,
    `${b.serviceNames.join(' + ')}`,
    `${b.dateFormatted}, ${b.slotLabel}`,
    `${b.customerName}, ${b.customerPhone}`,
    `${b.addressLine}, ${b.city} ${b.pincode}`,
    `Tariff: ${formatINR(b.subtotal)}`,
  ].join('\n');
}

export function BookingsHub({
  bookings,
  availability,
  latestBookingId,
  onReportPayment,
  onRescheduleBooking,
  onCancelBooking,
  onForgetBooking,
  onBookNewClick,
}: BookingsHubProps) {
  const [filterTab, setFilterTab] = useState<FilterTab>('all');

  const [payBooking, setPayBooking] = useState<BookingRecord | null>(null);
  const [payMode, setPayMode] = useState<SettlementMode>('cash');
  const [tipAmount, setTipAmount] = useState(0);
  const [utrInput, setUtrInput] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const upcomingDates = useMemo(() => getUpcomingDates(), []);
  const [rescheduleBooking, setRescheduleBooking] = useState<BookingRecord | null>(null);
  const [newDateIso, setNewDateIso] = useState('');
  const [newSlotId, setNewSlotId] = useState('');

  const [receiptBooking, setReceiptBooking] = useState<BookingRecord | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [cardError, setCardError] = useState<{ id: string; message: string } | null>(null);

  const counts = {
    all: bookings.length,
    upcoming: bookings.filter(isUpcoming).length,
    done: bookings.filter((b) => b.status === 'completed').length,
  };

  const filteredBookings = useMemo(() => {
    if (filterTab === 'upcoming') return bookings.filter(isUpcoming);
    if (filterTab === 'done') return bookings.filter((b) => b.status === 'completed');
    return bookings;
  }, [bookings, filterTab]);

  const run = async (fn: () => Promise<void>, onDone: () => void) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      onDone();
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  /* ---------------------------- Pay modal ---------------------------- */
  const openPayModal = (booking: BookingRecord) => {
    setPayBooking(booking);
    setPayMode(BUSINESS.upiId ? 'upi' : 'cash');
    setTipAmount(0);
    setUtrInput('');
    setCopiedUpi(false);
    setActionError(null);
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(BUSINESS.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleConfirmPayment = () => {
    if (!payBooking) return;
    const utr = utrInput.replace(/\s/g, '');
    if (payMode === 'upi' && !isValidUtr(utr)) {
      setActionError('Enter the 12-digit UPI reference (UTR) shown in your UPI app after paying.');
      return;
    }
    void run(
      () => onReportPayment(payBooking.id, { mode: payMode, tipAmount, utr }),
      () => setPayBooking(null)
    );
  };

  /* ------------------------- Reschedule modal ------------------------ */
  const openRescheduleModal = (booking: BookingRecord) => {
    setRescheduleBooking(booking);
    setNewDateIso(upcomingDates.some((d) => d.iso === booking.dateIso) ? booking.dateIso : upcomingDates[0].iso);
    setNewSlotId('');
    setActionError(null);
  };

  /** Availability for the reschedule picker, ignoring the booking's own seat. */
  const rescheduleSlotState = (dateIso: string, slotId: string) => {
    const s = availability?.[dateIso]?.[slotId];
    if (!s || !rescheduleBooking) return { selectable: false, text: 'Checking…' };
    const isOwn = rescheduleBooking.dateIso === dateIso && rescheduleBooking.slotId === slotId;
    if (isOwn) return { selectable: false, text: 'Current slot' };
    if (!s.open) return { selectable: false, text: 'Closed' };
    if (s.remaining <= 0) return { selectable: false, text: 'Booked out' };
    if (!rescheduleBooking.specialistAuto && s.busySpecialistIds.includes(rescheduleBooking.specialistId)) {
      return { selectable: false, text: `${rescheduleBooking.specialistName.split(' ')[0]} busy` };
    }
    return { selectable: true, text: `${s.remaining} open` };
  };

  const handleConfirmReschedule = () => {
    if (!rescheduleBooking) return;
    if (!newSlotId || !rescheduleSlotState(newDateIso, newSlotId).selectable) {
      setActionError('Please choose an available date and arrival slot.');
      return;
    }
    void run(
      () => onRescheduleBooking(rescheduleBooking.id, newDateIso, newSlotId),
      () => setRescheduleBooking(null)
    );
  };

  /* ------------------------------ Cancel ----------------------------- */
  const handleCancel = async (id: string) => {
    setBusy(true);
    setCardError(null);
    try {
      await onCancelBooking(id);
      setConfirmCancelId(null);
    } catch (err) {
      setCardError({ id, message: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  /* ------------------------------ Receipt ---------------------------- */
  const handleDownloadReceipt = (booking: BookingRecord) => {
    const contact = [BUSINESS.phone, BUSINESS.email].filter(Boolean).join(' · ');
    const lines = [
      BUSINESS.name.toUpperCase(),
      'Sofa Cleaning, Cushion Care & Sofa Repairs',
      '--------------------------------------------------',
      `Booking Reference : ${booking.id}`,
      `Status            : ${statusLabel(booking)}`,
      `Scheduled Slot    : ${booking.dateFormatted} · ${booking.slotLabel} (IST)`,
      `Seating Size      : ${booking.propertyTierLabel}`,
      `Services          : ${booking.serviceNames.join(', ')}`,
      ...(booking.addOnNames.length > 0 ? [`Add-Ons           : ${booking.addOnNames.join(', ')}`] : []),
      '--------------------------------------------------',
      `Customer          : ${booking.customerName} (${booking.customerPhone})`,
      `Service Address   : ${booking.addressLine}, ${booking.city} ${booking.pincode}`,
      `Specialist        : ${booking.specialistName} (${booking.specialistCode})`,
      '--------------------------------------------------',
      `Service Tariff    : ${formatINR(booking.subtotal)}`,
      `Tip               : ${formatINR(booking.tipAmount)}`,
      `Amount Paid       : ${booking.paymentStatus === 'paid' ? formatINR(booking.totalPaid) : formatINR(0)}`,
      ...(booking.paymentReference ? [`Payment Reference : ${booking.paymentReference}`] : []),
      '--------------------------------------------------',
      ...(contact ? [`Contact: ${contact}`] : []),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${booking.id}-Amardeep-Booking.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const payTotal = payBooking ? payBooking.subtotal + tipAmount : 0;
  const payUri = payBooking ? upiPayUri(payTotal, `Booking ${payBooking.id}`) : null;

  return (
    <section id="bookings" className="border-b border-[#E5E0D8] bg-[#F8F7F4] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <Reveal>
            <p className="text-xs font-medium text-[#9A6B2F]">My Bookings</p>
            <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#1C1A17] sm:text-4xl">
              Manage your slots and record your payment.
            </h2>
            <p className="mt-2 text-xs text-[#5C564E]">
              Bookings made on this device are listed here.
            </p>
          </Reveal>

          {bookings.length > 0 && (
            <Reveal delay={0.1} className="self-start sm:self-auto">
              <SegmentedTabs
                items={[
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'upcoming', label: `Upcoming (${counts.upcoming})` },
                  { id: 'done', label: `Completed (${counts.done})` },
                ]}
                value={filterTab}
                onChange={setFilterTab}
                layoutId="bookings-filter"
                ariaLabel="Filter bookings"
              />
            </Reveal>
          )}
        </div>

        {bookings.length === 0 ? (
          <Reveal className="mt-10 border border-[#E5E0D8] bg-[#FFFFFF] p-10 text-center">
            <p className="font-serif text-2xl font-medium text-[#1C1A17]">No slots reserved yet.</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#5C564E]">
              Configure your services above and lock an arrival slot with ₹0 advance. Your booking
              reference, assigned specialist and payment options will appear here.
            </p>
            <motion.button
              type="button"
              onClick={onBookNewClick}
              {...cta({ backgroundColor: '#1C1A17' }, { backgroundColor: '#9A6B2F' })}
              className="mt-6 rounded-sm bg-[#1C1A17] px-5 py-3 text-xs font-semibold text-[#F8F7F4]"
            >
              Book Your First Slot
            </motion.button>
          </Reveal>
        ) : filteredBookings.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 border border-[#E5E0D8] bg-[#FFFFFF] p-8 text-center"
          >
            <p className="text-sm text-[#5C564E]">No bookings in this view. Switch to “All” to see every booking.</p>
          </motion.div>
        ) : (
          <div className="mt-10 space-y-6">
            <AnimatePresence mode="popLayout" initial={false}>
            {filteredBookings.map((booking, index) => {
              const isJustCreated = booking.id === latestBookingId;
              const isPayDue = booking.status === 'confirmed' && booking.paymentStatus === 'due';
              const changeable = canChange(booking);
              const waLink = isJustCreated ? whatsappHref(bookingSummaryText(booking)) : null;

              return (
                <motion.article
                  key={booking.id}
                  layout
                  initial={{ opacity: 0, y: 28, scale: isJustCreated ? 0.97 : 1 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.15 }}
                  exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.2 } }}
                  animate={{
                    borderColor: isJustCreated ? '#9A6B2F' : '#E5E0D8',
                    boxShadow: isJustCreated ? '0 0 0 3px rgba(154,107,47,0.18)' : '0 0 0 0px rgba(154,107,47,0)',
                  }}
                  transition={{ duration: 0.55, ease: EASE_OUT, delay: Math.min(index, 4) * 0.06 }}
                  className="border bg-[#FFFFFF] p-6 sm:p-8"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C564E]">
                        <span className="font-mono font-medium text-[#1C1A17]">{booking.id}</span>
                        <span aria-hidden="true">·</span>
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span
                            key={statusLabel(booking)}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.2 }}
                            className="font-medium text-[#9A6B2F]"
                          >
                            {statusLabel(booking)}
                          </motion.span>
                        </AnimatePresence>
                        {isJustCreated && (
                          <>
                            <span aria-hidden="true">·</span>
                            <motion.span
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ type: 'spring', stiffness: 400, damping: 18, delay: 0.3 }}
                              className="font-semibold text-[#1C1A17]"
                            >
                              Slot Confirmed
                            </motion.span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-2 font-serif text-2xl font-medium text-[#1C1A17]">
                        {booking.serviceNames.join(' + ')}
                      </h3>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="block text-xs text-[#5C564E]">
                        {booking.paymentStatus === 'paid' ? 'Total Paid' : 'Service Tariff'}
                      </span>
                      <span className="font-mono text-2xl font-medium text-[#1C1A17] tabular-nums">
                        {formatINR(booking.paymentStatus === 'paid' ? booking.totalPaid : booking.subtotal)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div>
                      <p className="text-[11px] font-semibold text-[#5C564E]">Arrival Date &amp; Window (IST)</p>
                      <p className="mt-1.5 text-sm font-medium text-[#1C1A17]">{booking.dateFormatted}</p>
                      <p className="font-mono text-xs text-[#5C564E] tabular-nums">{booking.slotLabel}</p>
                      <p className="mt-2 text-xs text-[#5C564E]">{booking.propertyTierLabel}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-[#5C564E]">Assigned Specialist</p>
                      <p className="mt-1.5 text-sm font-medium text-[#1C1A17]">{booking.specialistName}</p>
                      <p className="font-mono text-xs text-[#9A6B2F]">{booking.specialistCode}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-[#5C564E]">Customer &amp; Site Address</p>
                      <p className="mt-1.5 text-sm font-medium text-[#1C1A17]">{booking.customerName}</p>
                      <p className="text-xs text-[#5C564E]">{booking.addressLine}</p>
                      <p className="text-xs text-[#5C564E]">
                        {booking.city} {booking.pincode} <span aria-hidden="true">·</span>{' '}
                        <span className="font-mono tabular-nums">{booking.customerPhone}</span>
                      </p>
                    </div>
                  </div>

                  {booking.addOnNames.length > 0 && (
                    <p className="mt-5 text-xs text-[#5C564E]">
                      Add-ons included: <span className="text-[#1C1A17]">{booking.addOnNames.join(' · ')}</span>
                    </p>
                  )}

                  {booking.paymentReference && booking.status !== 'cancelled' && (
                    <p className="mt-3 text-xs text-[#5C564E]">
                      Payment reference: <span className="font-mono text-[#1C1A17]">{booking.paymentReference}</span>
                      {booking.tipAmount > 0 && (
                        <>
                          {' '}
                          <span aria-hidden="true">·</span> Includes{' '}
                          <span className="font-mono text-[#9A6B2F]">{formatINR(booking.tipAmount)}</span> tip
                        </>
                      )}
                    </p>
                  )}

                  {waLink && (
                    <motion.a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      {...cta({ backgroundColor: '#FFFFFF', color: '#1C1A17' }, { backgroundColor: '#1C1A17', color: '#F8F7F4' })}
                      className="mt-5 inline-flex items-center gap-2 rounded-sm border border-[#1C1A17] px-4 py-2.5 text-xs font-semibold text-[#1C1A17]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Also send these details to Amardeep on WhatsApp</span>
                    </motion.a>
                  )}

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E0D8] pt-5">
                    <div className="flex flex-wrap items-center gap-3">
                      {isPayDue && (
                        <motion.button
                          type="button"
                          onClick={() => openPayModal(booking)}
                          {...cta({ backgroundColor: '#9A6B2F' }, { backgroundColor: '#7D5422' })}
                          className="inline-flex shrink-0 items-center gap-2 rounded-sm bg-[#9A6B2F] px-5 py-2.5 text-xs font-semibold whitespace-nowrap text-white"
                        >
                          <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Record Payment</span>
                        </motion.button>
                      )}

                      <motion.button
                        type="button"
                        onClick={() => setReceiptBooking(booking)}
                        {...cta({ borderColor: '#E5E0D8' }, { borderColor: '#1C1A17' })}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-[#E5E0D8] px-4 py-2.5 text-xs font-medium whitespace-nowrap text-[#1C1A17]"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View Details</span>
                      </motion.button>

                      {changeable && (
                        <motion.button
                          type="button"
                          onClick={() => openRescheduleModal(booking)}
                          initial="rest"
                          animate="rest"
                          whileHover="hover"
                          whileTap={{ scale: 0.97 }}
                          variants={{ rest: { borderColor: '#E5E0D8', scale: 1 }, hover: { borderColor: '#1C1A17', scale: 1.03 } }}
                          transition={interactive}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-[#E5E0D8] px-4 py-2.5 text-xs font-medium whitespace-nowrap text-[#1C1A17]"
                        >
                          <motion.span className="inline-flex" variants={{ rest: { rotate: 0 }, hover: { rotate: 180 } }} transition={{ duration: 0.45, ease: EASE_OUT }}>
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          </motion.span>
                          <span>Reschedule Slot</span>
                        </motion.button>
                      )}
                    </div>

                    {changeable ? (
                      <div>
                        <AnimatePresence mode="wait" initial={false}>
                        {confirmCancelId === booking.id ? (
                          <motion.div
                            key="confirm"
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            transition={{ duration: 0.18 }}
                            className="flex items-center gap-2 text-xs"
                          >
                            <span className="text-[#5C564E]">Release this slot?</span>
                            <motion.button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleCancel(booking.id)}
                              {...tap()}
                              className="font-semibold text-[#9A3412] underline underline-offset-4 disabled:opacity-60"
                            >
                              Yes, Cancel
                            </motion.button>
                            <motion.button
                              type="button"
                              onClick={() => setConfirmCancelId(null)}
                              {...tap({ color: '#1C1A17' })}
                              className="text-[#5C564E]"
                            >
                              Keep
                            </motion.button>
                          </motion.div>
                        ) : (
                          <motion.button
                            key="cancel"
                            type="button"
                            onClick={() => setConfirmCancelId(booking.id)}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0, color: '#5C564E' }}
                            exit={{ opacity: 0, x: -10 }}
                            whileHover={{ color: '#9A3412' }}
                            whileTap={{ scale: 0.94 }}
                            transition={interactive}
                            className="text-xs font-medium text-[#5C564E] underline underline-offset-4"
                          >
                            Cancel Slot
                          </motion.button>
                        )}
                        </AnimatePresence>
                      </div>
                    ) : booking.status === 'confirmed' && booking.paymentStatus === 'due' ? (
                      <p className="text-[11px] text-[#5C564E]">
                        Changes close 2 hrs before arrival{BUSINESS.phone ? ` — call ${BUSINESS.phone}` : ''}
                      </p>
                    ) : booking.status !== 'confirmed' ? (
                      <motion.button
                        type="button"
                        onClick={() => onForgetBooking(booking.id)}
                        {...tap({ color: '#1C1A17' })}
                        className="text-xs font-medium text-[#5C564E] underline underline-offset-4"
                      >
                        Remove from this device
                      </motion.button>
                    ) : null}
                  </div>

                  <AnimatePresence>
                    {cardError?.id === booking.id && (
                      <motion.p
                        role="alert"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-3 overflow-hidden text-xs text-[#9A3412]"
                      >
                        {cardError.message}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </motion.article>
              );
            })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Record payment */}
      <AnimatePresence>
      {payBooking && (
        <Modal key="pay" onClose={() => setPayBooking(null)} labelledBy="pay-modal-title" className="max-w-lg">
          <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D8] pb-4">
            <div>
              <p className="text-xs font-medium text-[#9A6B2F]">Pay After Service</p>
              <h3 id="pay-modal-title" className="mt-1 font-serif text-3xl font-medium text-[#1C1A17]">
                Record your payment
              </h3>
              <p className="mt-0.5 text-xs text-[#5C564E]">
                Booking <span className="font-mono">{payBooking.id}</span> · {payBooking.specialistName}
              </p>
            </div>
            <motion.button
              type="button"
              onClick={() => setPayBooking(null)}
              aria-label="Close payment dialog"
              {...tap({ color: '#1C1A17', borderColor: '#1C1A17' })}
              className="inline-flex h-9 w-9 items-center justify-center border border-[#E5E0D8] text-[#5C564E]"
            >
              <X className="h-4 w-4" />
            </motion.button>
          </div>

          {BUSINESS.upiId && (
            <SegmentedTabs
              role="group"
              ariaLabel="Payment method"
              layoutId="pay-mode"
              value={payMode}
              onChange={setPayMode}
              className="mt-5 grid grid-cols-2"
              itemClassName="py-2.5 font-semibold"
              items={[
                { id: 'upi', label: <><QrCode className="h-3.5 w-3.5" aria-hidden="true" /> UPI to Amardeep</> },
                { id: 'cash', label: <><Wallet className="h-3.5 w-3.5" aria-hidden="true" /> Cash to Specialist</> },
              ]}
            />
          )}

          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold text-[#1C1A17]">Add a tip for {payBooking.specialistName}?</span>
              <span className="text-[11px] text-[#5C564E]">Optional</span>
            </div>
            <div className="mt-2.5 grid grid-cols-4 gap-2">
              {TIP_OPTIONS.map((amt) => (
                <Tile
                  key={amt}
                  tone="dark"
                  selected={tipAmount === amt}
                  onClick={() => setTipAmount(amt)}
                  className="py-2 font-mono text-xs font-medium tabular-nums"
                >
                  {amt === 0 ? 'No Tip' : `+₹${amt}`}
                </Tile>
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
          {payMode === 'upi' && payUri ? (
            <motion.div
              key="upi"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="mt-5 flex flex-col items-center border border-[#E5E0D8] bg-[#F8F7F4] p-5 text-center"
            >
              <UpiQrCode uri={payUri} label={`UPI QR code to pay ${formatINR(payTotal)} to ${BUSINESS.upiName}`} />
              <p className="mt-3 text-xs text-[#5C564E]">
                Scan with any UPI app to pay <strong className="text-[#1C1A17]">{formatINR(payTotal)}</strong> to{' '}
                <strong className="text-[#1C1A17]">{BUSINESS.upiName}</strong>
              </p>
              <motion.a
                href={payUri}
                {...cta({ backgroundColor: '#1C1A17' }, { backgroundColor: '#9A6B2F' })}
                className="mt-3 inline-flex items-center gap-1.5 rounded-sm bg-[#1C1A17] px-4 py-2 text-xs font-semibold text-[#F8F7F4] sm:hidden"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                Open UPI app
              </motion.a>
              <div className="mt-3 flex items-center gap-2 border border-[#E5E0D8] bg-[#FFFFFF] px-3 py-2">
                <span className="font-mono text-xs text-[#1C1A17]">{BUSINESS.upiId}</span>
                <motion.button
                  type="button"
                  onClick={handleCopyUpi}
                  {...tap({ color: '#7D5422' })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A6B2F]"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={copiedUpi ? 'copied' : 'copy'}
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={{ duration: 0.15 }}
                      className="inline-flex items-center gap-1"
                    >
                      {copiedUpi ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                    </motion.span>
                  </AnimatePresence>
                </motion.button>
              </div>
              <div className="mt-4 w-full text-left">
                <label htmlFor="utr-reference" className="block text-[11px] font-medium text-[#1C1A17]">
                  UPI reference number (UTR) — 12 digits, shown in your UPI app after paying
                </label>
                <input
                  id="utr-reference"
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value.replace(/[^\d\s]/g, ''))}
                  placeholder="e.g. 432891045612"
                  className="mt-1 w-full border border-[#D8D2C8] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1C1A17] placeholder:font-sans placeholder:text-[#9A948A]"
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="cash"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="mt-5 border border-[#E5E0D8] bg-[#F8F7F4] p-5"
            >
              <p className="text-sm font-semibold text-[#1C1A17]">Cash to {payBooking.specialistName}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5C564E]">
                Hand {formatINR(payTotal)} to {payBooking.specialistName} (
                <span className="font-mono">{payBooking.specialistCode}</span>) after inspecting the
                finished job, then record it below.
              </p>
            </motion.div>
          )}
          </AnimatePresence>

          <div className="mt-6 border-t border-[#E5E0D8] pt-5">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-[#1C1A17]">Total</span>
              <span className="font-mono text-2xl font-medium text-[#1C1A17] tabular-nums">{formatINR(payTotal)}</span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#5C564E]">
              Amardeep confirms every payment. Your booking shows “Paid” once it has been verified.
            </p>
            <AnimatePresence>
              {actionError && (
                <motion.p
                  key={actionError}
                  role="alert"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto', x: [0, -5, 5, -2, 2, 0] }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.35 }}
                  className="mt-3 overflow-hidden text-xs text-[#9A3412]"
                >
                  {actionError}
                </motion.p>
              )}
            </AnimatePresence>
            <motion.button
              type="button"
              disabled={busy}
              onClick={handleConfirmPayment}
              {...cta({ backgroundColor: '#9A6B2F', opacity: busy ? 0.7 : 1 }, { backgroundColor: '#7D5422' }, { disabled: busy, lift: true })}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[#9A6B2F] px-5 py-3.5 text-xs font-semibold text-white"
            >
              {busy && (
                <Spinner>
                  <Loader2 className="h-3.5 w-3.5" />
                </Spinner>
              )}
              {payMode === 'upi' ? `I have paid ${formatINR(payTotal)} by UPI` : `I have paid ${formatINR(payTotal)} in cash`}
            </motion.button>
          </div>
        </Modal>
      )}
      </AnimatePresence>

      {/* Reschedule */}
      <AnimatePresence>
      {rescheduleBooking && (
        <Modal key="reschedule" onClose={() => setRescheduleBooking(null)} labelledBy="reschedule-modal-title" className="max-w-lg">
          <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D8] pb-4">
            <div>
              <p className="text-xs text-[#9A6B2F]">Free Slot Reschedule</p>
              <h3 id="reschedule-modal-title" className="mt-1 font-serif text-2xl font-medium text-[#1C1A17]">
                Choose a New Arrival Window
              </h3>
            </div>
            <motion.button
              type="button"
              onClick={() => setRescheduleBooking(null)}
              aria-label="Close reschedule dialog"
              {...tap({ color: '#1C1A17', borderColor: '#1C1A17' })}
              className="inline-flex h-9 w-9 items-center justify-center border border-[#E5E0D8] text-[#5C564E]"
            >
              <X className="h-4 w-4" />
            </motion.button>
          </div>

          <div className="mt-5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1A17]">
              <Calendar className="h-3.5 w-3.5 text-[#9A6B2F]" aria-hidden="true" />
              <span>Select Date</span>
            </p>
            <div className="mt-2.5 grid grid-cols-5 gap-2">
              {upcomingDates.map((d) => (
                <Tile
                  key={d.iso}
                  tone="solid"
                  selected={newDateIso === d.iso}
                  onClick={() => {
                    setNewDateIso(d.iso);
                    setNewSlotId('');
                  }}
                  className="py-2 text-center"
                >
                  <span className="block text-[10px]">{d.weekday}</span>
                  <span className="block font-mono text-sm font-medium tabular-nums">
                    {d.dayNum} {d.monthShort}
                  </span>
                </Tile>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="text-xs font-semibold text-[#1C1A17]">Select Arrival Slot</p>
            <motion.div
              key={newDateIso}
              className="mt-2.5 grid grid-cols-2 gap-2.5"
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}
            >
              {TIME_SLOTS.map((slot) => {
                const state = rescheduleSlotState(newDateIso, slot.id);
                const selected = newSlotId === slot.id;
                return (
                  <motion.div key={slot.id} variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}>
                  <Tile
                    tone="dark"
                    selected={selected}
                    disabled={!state.selectable}
                    onClick={() => setNewSlotId(slot.id)}
                    className="w-full px-3.5 py-2.5 text-left"
                  >
                    <span className="flex items-center justify-between gap-2 font-mono text-xs font-medium tabular-nums">
                      <span>{slot.timeLabel}</span>
                      <span className={`font-sans text-[10px] ${selected ? 'text-[#C69C63]' : ''}`}>{state.text}</span>
                    </span>
                    <span className={`block text-[11px] ${selected ? 'text-[#D6D0C6]' : 'text-[#5C564E]'}`}>
                      {slot.windowLabel}
                    </span>
                  </Tile>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>

          <AnimatePresence>
            {actionError && (
              <motion.p
                key={actionError}
                role="alert"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto', x: [0, -5, 5, -2, 2, 0] }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.35 }}
                className="mt-4 overflow-hidden text-xs text-[#9A3412]"
              >
                {actionError}
              </motion.p>
            )}
          </AnimatePresence>

          <div className="mt-6 flex justify-end gap-3 border-t border-[#E5E0D8] pt-5">
            <motion.button
              type="button"
              onClick={() => setRescheduleBooking(null)}
              {...cta({ color: '#5C564E', borderColor: '#E5E0D8' }, { color: '#1C1A17', borderColor: '#1C1A17' })}
              className="rounded-sm border border-[#E5E0D8] px-4 py-2.5 text-xs font-medium text-[#5C564E]"
            >
              Keep current slot
            </motion.button>
            <motion.button
              type="button"
              disabled={busy}
              onClick={handleConfirmReschedule}
              {...cta({ backgroundColor: '#9A6B2F', opacity: busy ? 0.7 : 1 }, { backgroundColor: '#7D5422' }, { disabled: busy })}
              className="inline-flex items-center gap-2 rounded-sm bg-[#9A6B2F] px-5 py-2.5 text-xs font-semibold text-white"
            >
              {busy && (
                <Spinner>
                  <Loader2 className="h-3.5 w-3.5" />
                </Spinner>
              )}
              Update Slot
            </motion.button>
          </div>
        </Modal>
      )}
      </AnimatePresence>

      {/* Details / receipt */}
      <AnimatePresence>
      {receiptBooking && (
        <Modal key="receipt" onClose={() => setReceiptBooking(null)} labelledBy="receipt-modal-title" className="max-w-lg">
          <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D8] pb-4">
            <div>
              <p className="font-serif text-2xl font-semibold text-[#1C1A17]">{BUSINESS.name}</p>
              <p id="receipt-modal-title" className="mt-0.5 text-xs text-[#5C564E]">
                Booking Details · <span className="font-mono">{receiptBooking.id}</span>
              </p>
            </div>
            <motion.button
              type="button"
              onClick={() => setReceiptBooking(null)}
              aria-label="Close booking details"
              {...tap({ color: '#1C1A17', borderColor: '#1C1A17' })}
              className="inline-flex h-9 w-9 items-center justify-center border border-[#E5E0D8] text-[#5C564E]"
            >
              <X className="h-4 w-4" />
            </motion.button>
          </div>

          <motion.dl
            className="mt-5 space-y-3 text-xs"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1, ease: EASE_OUT }}
          >
            <div className="flex justify-between gap-4">
              <dt className="text-[#5C564E]">Customer</dt>
              <dd className="text-right font-medium text-[#1C1A17]">
                {receiptBooking.customerName} ({receiptBooking.customerPhone})
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5C564E]">Address</dt>
              <dd className="max-w-xs text-right text-[#1C1A17]">
                {receiptBooking.addressLine}, {receiptBooking.city} {receiptBooking.pincode}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5C564E]">Reserved Slot (IST)</dt>
              <dd className="text-right font-mono text-[#1C1A17] tabular-nums">
                {receiptBooking.dateFormatted} · {receiptBooking.slotLabel}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5C564E]">Specialist</dt>
              <dd className="text-right font-medium text-[#1C1A17]">
                {receiptBooking.specialistName} ({receiptBooking.specialistCode})
              </dd>
            </div>
            <div className="border-t border-[#E5E0D8] pt-3">
              <dt className="text-[#5C564E]">Treatments</dt>
              <dd className="mt-1 font-medium text-[#1C1A17]">{receiptBooking.serviceNames.join(' · ')}</dd>
              {receiptBooking.addOnNames.length > 0 && (
                <dd className="mt-1 text-[#5C564E]">Add-ons: {receiptBooking.addOnNames.join(' · ')}</dd>
              )}
            </div>
            <div className="flex justify-between gap-4 border-t border-[#E5E0D8] pt-3">
              <dt className="text-[#5C564E]">Service Tariff</dt>
              <dd className="font-mono text-sm font-medium text-[#1C1A17] tabular-nums">{formatINR(receiptBooking.subtotal)}</dd>
            </div>
            {receiptBooking.tipAmount > 0 && (
              <div className="flex justify-between gap-4">
                <dt className="text-[#5C564E]">Tip</dt>
                <dd className="font-mono text-sm text-[#1C1A17] tabular-nums">{formatINR(receiptBooking.tipAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4 border-t border-[#E5E0D8] pt-3">
              <dt className="font-semibold text-[#1C1A17]">Status</dt>
              <dd className="text-right font-semibold text-[#9A6B2F]">{statusLabel(receiptBooking)}</dd>
            </div>
            {receiptBooking.paymentReference && (
              <div className="flex justify-between gap-4">
                <dt className="text-[#5C564E]">Payment Reference</dt>
                <dd className="font-mono text-[#1C1A17]">{receiptBooking.paymentReference}</dd>
              </div>
            )}
          </motion.dl>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#E5E0D8] pt-5">
            <motion.button
              type="button"
              onClick={() => handleDownloadReceipt(receiptBooking)}
              initial="rest"
              animate="rest"
              whileHover="hover"
              whileTap={{ scale: 0.97 }}
              variants={{ rest: { backgroundColor: '#1C1A17', scale: 1 }, hover: { backgroundColor: '#9A6B2F', scale: 1.03 } }}
              transition={interactive}
              className="inline-flex items-center gap-2 rounded-sm bg-[#1C1A17] px-4 py-2.5 text-xs font-semibold text-[#F8F7F4]"
            >
              <motion.span className="inline-flex" variants={{ rest: { y: 0 }, hover: { y: [0, 3, 0], transition: { repeat: Infinity, duration: 0.8 } } }}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              </motion.span>
              <span>Download</span>
            </motion.button>
          </div>
        </Modal>
      )}
      </AnimatePresence>
    </section>
  );
}
