import {
  Calendar,
  Check,
  Copy,
  Download,
  FileText,
  QrCode,
  RefreshCw,
  Wallet,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatINR, getUpcomingDates, TIME_SLOTS } from '../data/catalog';
import { BookingRecord, ProSettlementMode } from '../types/booking';

interface BookingsHubProps {
  bookings: BookingRecord[];
  latestBookingId: string | null;
  onSettlePaymentToPro: (
    bookingId: string,
    payload: {
      settlementMode: ProSettlementMode;
      tipAmount: number;
      paymentReference: string;
    }
  ) => void;
  onRescheduleBooking: (
    bookingId: string,
    dateIso: string,
    dateFormatted: string,
    slotId: string,
    slotLabel: string
  ) => void;
  onCancelBooking: (bookingId: string) => void;
  onBookNewClick: () => void;
}

const TIP_OPTIONS = [0, 50, 100, 200];

function StylizedUpiQr({ upiId }: { upiId: string }) {
  // Deterministic crisp architectural QR pattern derived from UPI handle
  const seed = Array.from(upiId).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const cells: Array<{ x: number; y: number }> = [];
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 11; col++) {
      const inCorner =
        (row < 3 && col < 3) || (row < 3 && col > 7) || (row > 7 && col < 3);
      if (inCorner) continue;
      if ((row * 13 + col * 7 + seed) % 3 === 0 || (row + col + seed) % 5 === 0) {
        cells.push({ x: col, y: row });
      }
    }
  }

  return (
    <svg
      viewBox="0 0 132 132"
      className="h-36 w-36 border border-[#E5E0D8] bg-white p-2"
      role="img"
      aria-label={`Direct UPI QR code for ${upiId}`}
    >
      {/* Corner finder squares */}
      <rect x="6" y="6" width="30" height="30" fill="none" stroke="#1C1A17" strokeWidth="4" />
      <rect x="14" y="14" width="14" height="14" fill="#1C1A17" />

      <rect x="96" y="6" width="30" height="30" fill="none" stroke="#1C1A17" strokeWidth="4" />
      <rect x="104" y="14" width="14" height="14" fill="#1C1A17" />

      <rect x="6" y="96" width="30" height="30" fill="none" stroke="#1C1A17" strokeWidth="4" />
      <rect x="14" y="104" width="14" height="14" fill="#1C1A17" />

      {/* Center brass mark */}
      <rect x="56" y="56" width="20" height="20" fill="#9A6B2F" />
      <rect x="61" y="61" width="10" height="10" fill="#FFFFFF" />

      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={11 + cell.x * 10}
          y={11 + cell.y * 10}
          width="7.5"
          height="7.5"
          fill="#1C1A17"
        />
      ))}
    </svg>
  );
}

export function BookingsHub({
  bookings,
  latestBookingId,
  onSettlePaymentToPro,
  onRescheduleBooking,
  onCancelBooking,
  onBookNewClick,
}: BookingsHubProps) {
  const [filterTab, setFilterTab] = useState<'active' | 'completed' | 'all'>('all');
  const [payModalBooking, setPayModalBooking] = useState<BookingRecord | null>(null);
  const [settlementMode, setSettlementMode] = useState<ProSettlementMode>('upi-to-pro');
  const [tipAmount, setTipAmount] = useState<number>(0);
  const [utrInput, setUtrInput] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [rescheduleBooking, setRescheduleBooking] = useState<BookingRecord | null>(null);
  const upcomingDates = useMemo(() => getUpcomingDates(10), []);
  const [newDateIso, setNewDateIso] = useState<string>(upcomingDates[1]?.iso ?? upcomingDates[0].iso);
  const [newSlotId, setNewSlotId] = useState<string>('slot-1030');

  const [receiptBooking, setReceiptBooking] = useState<BookingRecord | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const filteredBookings = useMemo(() => {
    if (filterTab === 'active') {
      return bookings.filter((b) => b.status === 'confirmed');
    }
    if (filterTab === 'completed') {
      return bookings.filter((b) => b.status === 'completed');
    }
    return bookings;
  }, [bookings, filterTab]);

  const openPayToProModal = (booking: BookingRecord) => {
    setPayModalBooking(booking);
    setSettlementMode('upi-to-pro');
    setTipAmount(0);
    setUtrInput('');
    setCopiedUpi(false);
  };

  const handleCopyUpi = async (upiId: string) => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleConfirmProPayment = () => {
    if (!payModalBooking) return;
    const refNumber =
      settlementMode === 'upi-to-pro'
        ? utrInput.trim() || `UPI-PRO-${Math.floor(100000 + Math.random() * 900000)}`
        : `CASH-PRO-${Math.floor(1000 + Math.random() * 9000)}`;

    onSettlePaymentToPro(payModalBooking.id, {
      settlementMode,
      tipAmount,
      paymentReference: refNumber,
    });
    setPayModalBooking(null);
  };

  const openRescheduleModal = (booking: BookingRecord) => {
    setRescheduleBooking(booking);
    setNewDateIso(booking.dateIso);
    setNewSlotId(booking.slotId);
  };

  const handleConfirmReschedule = () => {
    if (!rescheduleBooking) return;
    const dateObj = upcomingDates.find((d) => d.iso === newDateIso) ?? upcomingDates[0];
    const slotObj = TIME_SLOTS.find((s) => s.id === newSlotId) ?? TIME_SLOTS[0];
    onRescheduleBooking(
      rescheduleBooking.id,
      dateObj.iso,
      dateObj.fullLabel,
      slotObj.id,
      slotObj.windowLabel
    );
    setRescheduleBooking(null);
  };

  const handleDownloadReceipt = (booking: BookingRecord) => {
    const lines = [
      'AMARDEEP CLEANING & SERVICE',
      'Sofa Cleaning, Cushion Care & Sofa Repairs · Surat, Gujarat',
      '--------------------------------------------------',
      `Booking Reference : ${booking.id}`,
      `Status            : ${booking.status.toUpperCase()}`,
      `Scheduled Slot    : ${booking.dateFormatted} · ${booking.slotLabel}`,
      `Seating Tier      : ${booking.propertyTierLabel}`,
      `Services          : ${booking.serviceNames.join(', ')}`,
      ...(booking.addOnNames.length > 0
        ? [`Add-Ons           : ${booking.addOnNames.join(', ')}`]
        : []),
      '--------------------------------------------------',
      `Customer          : ${booking.customerName} (${booking.customerPhone})`,
      `Service Address   : ${booking.addressLine}, ${booking.cityPincode}`,
      `Assigned Pro      : ${booking.specialistName} (${booking.specialistCode})`,
      `Specialist UPI    : ${booking.specialistUpiId}`,
      '--------------------------------------------------',
      `Service Tariff    : ${formatINR(booking.subtotal)} (GST Inclusive)`,
      `Specialist Tip    : ${formatINR(booking.tipAmount)}`,
      `Total Paid        : ${formatINR(booking.totalPaid)}`,
      `Payment Status    : ${
        booking.paymentStatus === 'due-to-pro'
          ? 'Due Directly to Specialist on Completion'
          : booking.paymentStatus === 'paid-to-pro'
          ? `Paid Directly to ${booking.specialistName} (${booking.settlementMode === 'cash-to-pro' ? 'Cash' : 'UPI'})`
          : 'Paid Online via UPI'
      }`,
      ...(booking.paymentReference ? [`Reference ID      : ${booking.paymentReference}`] : []),
      '--------------------------------------------------',
      'Dispatch Support: +91 98250 41720 · care@amardeepcleaning.in',
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${booking.id}-Amardeep-Receipt.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getPaymentStatusLabel = (b: BookingRecord) => {
    if (b.status === 'cancelled') return 'Cancelled · Slot Released';
    if (b.paymentStatus === 'due-to-pro') return `Due Directly to ${b.specialistName}`;
    if (b.paymentStatus === 'paid-to-pro') {
      return `Settled to ${b.specialistName} (${b.settlementMode === 'cash-to-pro' ? 'Cash' : 'UPI'})`;
    }
    return 'Paid Online via UPI';
  };

  return (
    <section id="bookings" className="border-b border-[#E5E0D8] bg-[#F8F7F4] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#9A6B2F]">My Bookings &amp; Direct Settlement</p>
            <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#1C1A17] sm:text-4xl">
              Manage your slots and pay your specialist directly.
            </h2>
          </div>

          {bookings.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter bookings"
              className="flex items-center gap-1 rounded-sm bg-[#EFECE6] p-1 self-start sm:self-auto"
            >
              {(
                [
                  { id: 'all', label: `All (${bookings.length})` },
                  {
                    id: 'active',
                    label: `Upcoming (${bookings.filter((b) => b.status === 'confirmed').length})`,
                  },
                  {
                    id: 'completed',
                    label: `Paid (${bookings.filter((b) => b.status === 'completed').length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filterTab === tab.id}
                  onClick={() => setFilterTab(tab.id)}
                  className={`rounded-sm px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    filterTab === tab.id
                      ? 'bg-[#FFFFFF] text-[#1C1A17] shadow-xs'
                      : 'text-[#5C564E] hover:text-[#1C1A17]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Empty State */}
        {bookings.length === 0 ? (
          <div className="mt-10 border border-[#E5E0D8] bg-[#FFFFFF] p-10 text-center">
            <p className="font-serif text-2xl font-medium text-[#1C1A17]">
              No slots reserved yet.
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#5C564E]">
              Configure your services above and lock an arrival slot with ₹0 advance. Your booking
              ticket, assigned specialist ID, and direct UPI / Cash settlement controls will appear
              here immediately.
            </p>
            <button
              type="button"
              onClick={onBookNewClick}
              className="mt-6 rounded-sm bg-[#1C1A17] px-5 py-3 text-xs font-semibold text-[#F8F7F4] transition-colors hover:bg-[#9A6B2F]"
            >
              Book Your First Slot
            </button>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="mt-10 border border-[#E5E0D8] bg-[#FFFFFF] p-8 text-center">
            <p className="text-sm text-[#5C564E]">
              No bookings in this view. Switch to “All” to see your full reservation history.
            </p>
          </div>
        ) : (
          <div className="mt-10 space-y-6">
            {filteredBookings.map((booking) => {
              const isJustCreated = booking.id === latestBookingId;
              const isPayDue = booking.status === 'confirmed' && booking.paymentStatus === 'due-to-pro';

              return (
                <article
                  key={booking.id}
                  className={`border bg-[#FFFFFF] p-6 sm:p-8 ${
                    isJustCreated ? 'border-[#9A6B2F]' : 'border-[#E5E0D8]'
                  }`}
                >
                  {/* Top Metadata Line (Zero-Pill discipline) */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E0D8] pb-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C564E]">
                        <span className="font-mono font-medium text-[#1C1A17]">{booking.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#9A6B2F]">
                          {getPaymentStatusLabel(booking)}
                        </span>
                        {isJustCreated && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#1C1A17]">Slot Confirmed</span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-2 font-serif text-2xl font-medium text-[#1C1A17]">
                        {booking.serviceNames.join(' + ')}
                      </h3>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="block text-xs text-[#5C564E]">
                        {booking.paymentStatus === 'due-to-pro' && booking.status !== 'cancelled'
                          ? 'Payable to Specialist'
                          : 'Total Settled'}
                      </span>
                      <span className="font-mono text-2xl font-medium text-[#1C1A17] tabular-nums">
                        {formatINR(
                          booking.paymentStatus === 'due-to-pro'
                            ? booking.subtotal
                            : booking.totalPaid
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Booking Grid Details */}
                  <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div>
                      <p className="text-[11px] font-semibold text-[#5C564E]">
                        Arrival Date &amp; Window
                      </p>
                      <p className="mt-1.5 text-sm font-medium text-[#1C1A17]">
                        {booking.dateFormatted}
                      </p>
                      <p className="font-mono text-xs text-[#5C564E] tabular-nums">
                        {booking.slotLabel}
                      </p>
                      <p className="mt-2 text-xs text-[#5C564E]">{booking.propertyTierLabel}</p>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold text-[#5C564E]">
                        Assigned Specialist (Direct Pay)
                      </p>
                      <p className="mt-1.5 text-sm font-medium text-[#1C1A17]">
                        {booking.specialistName}
                      </p>
                      <p className="font-mono text-xs text-[#9A6B2F]">{booking.specialistCode}</p>
                      <p className="mt-1 font-mono text-xs text-[#5C564E]">
                        UPI: {booking.specialistUpiId}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold text-[#5C564E]">
                        Customer &amp; Site Address
                      </p>
                      <p className="mt-1.5 text-sm font-medium text-[#1C1A17]">
                        {booking.customerName}
                      </p>
                      <p className="text-xs text-[#5C564E]">{booking.addressLine}</p>
                      <p className="text-xs text-[#5C564E]">
                        {booking.cityPincode} <span aria-hidden="true">·</span>{' '}
                        <span className="font-mono tabular-nums">{booking.customerPhone}</span>
                      </p>
                    </div>
                  </div>

                  {booking.addOnNames.length > 0 && (
                    <p className="mt-5 text-xs text-[#5C564E]">
                      Add-ons included:{' '}
                      <span className="text-[#1C1A17]">{booking.addOnNames.join(' · ')}</span>
                    </p>
                  )}

                  {booking.paymentReference && (
                    <p className="mt-3 text-xs text-[#5C564E]">
                      Settlement Reference:{' '}
                      <span className="font-mono text-[#1C1A17]">{booking.paymentReference}</span>
                      {booking.tipAmount > 0 && (
                        <>
                          {' '}
                          <span aria-hidden="true">·</span> Includes{' '}
                          <span className="font-mono text-[#9A6B2F]">
                            {formatINR(booking.tipAmount)}
                          </span>{' '}
                          direct appreciation to {booking.specialistName}
                        </>
                      )}
                    </p>
                  )}

                  {/* Action Footer */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E0D8] pt-5">
                    <div className="flex flex-wrap items-center gap-3">
                      {isPayDue && (
                        <button
                          type="button"
                          onClick={() => openPayToProModal(booking)}
                          className="inline-flex items-center gap-2 rounded-sm bg-[#9A6B2F] px-5 py-2.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#7D5422]"
                        >
                          <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Pay {booking.specialistName} Now (UPI / Cash)</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setReceiptBooking(booking)}
                        className="inline-flex items-center gap-1.5 rounded-sm border border-[#E5E0D8] px-4 py-2.5 text-xs font-medium text-[#1C1A17] whitespace-nowrap shrink-0 transition-colors hover:border-[#1C1A17]"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View Receipt</span>
                      </button>

                      {booking.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => openRescheduleModal(booking)}
                          className="inline-flex items-center gap-1.5 rounded-sm border border-[#E5E0D8] px-4 py-2.5 text-xs font-medium text-[#1C1A17] whitespace-nowrap shrink-0 transition-colors hover:border-[#1C1A17]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reschedule Slot</span>
                        </button>
                      )}
                    </div>

                    {booking.status === 'confirmed' && (
                      <div>
                        {confirmCancelId === booking.id ? (
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-[#5C564E]">Release this slot?</span>
                            <button
                              type="button"
                              onClick={() => {
                                onCancelBooking(booking.id);
                                setConfirmCancelId(null);
                              }}
                              className="font-semibold text-[#9A3412] underline underline-offset-4"
                            >
                              Yes, Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(null)}
                              className="text-[#5C564E] hover:text-[#1C1A17]"
                            >
                              Keep
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(booking.id)}
                            className="text-xs font-medium text-[#5C564E] underline underline-offset-4 transition-colors hover:text-[#9A3412]"
                          >
                            Cancel Slot
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal 1: Direct "Pay to Specialist" Settlement Modal */}
      {payModalBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pay-pro-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setPayModalBooking(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto border border-[#E5E0D8] bg-[#FFFFFF] p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D8] pb-4">
              <div>
                <p className="text-xs font-medium text-[#9A6B2F]">Direct Specialist Settlement</p>
                <h3
                  id="pay-pro-modal-title"
                  className="mt-1 font-serif text-3xl font-medium text-[#1C1A17]"
                >
                  Pay {payModalBooking.specialistName}
                </h3>
                <p className="mt-0.5 text-xs text-[#5C564E]">
                  <span className="font-mono">{payModalBooking.specialistCode}</span>{' '}
                  <span aria-hidden="true">·</span> Booking{' '}
                  <span className="font-mono">{payModalBooking.id}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayModalBooking(null)}
                aria-label="Close specialist payment modal"
                className="inline-flex h-9 w-9 items-center justify-center border border-[#E5E0D8] text-[#5C564E] hover:text-[#1C1A17]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mode Switcher: Direct UPI to Pro vs Cash to Pro */}
            <div className="mt-5 grid grid-cols-2 gap-2 rounded-sm bg-[#EFECE6] p-1">
              <button
                type="button"
                onClick={() => setSettlementMode('upi-to-pro')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-sm py-2.5 text-xs font-semibold transition-colors ${
                  settlementMode === 'upi-to-pro'
                    ? 'bg-[#FFFFFF] text-[#1C1A17] shadow-xs'
                    : 'text-[#5C564E] hover:text-[#1C1A17]'
                }`}
              >
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                <span>UPI Direct to Pro</span>
              </button>
              <button
                type="button"
                onClick={() => setSettlementMode('cash-to-pro')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-sm py-2.5 text-xs font-semibold transition-colors ${
                  settlementMode === 'cash-to-pro'
                    ? 'bg-[#FFFFFF] text-[#1C1A17] shadow-xs'
                    : 'text-[#5C564E] hover:text-[#1C1A17]'
                }`}
              >
                <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cash Handover</span>
              </button>
            </div>

            {settlementMode === 'upi-to-pro' ? (
              <div className="mt-5 flex flex-col items-center border border-[#E5E0D8] bg-[#F8F7F4] p-5 text-center">
                <StylizedUpiQr upiId={payModalBooking.specialistUpiId} />
                <p className="mt-3 text-xs text-[#5C564E]">
                  Scan with GPay, PhonePe, Paytm, or BHIM to pay{' '}
                  <strong className="text-[#1C1A17]">{payModalBooking.specialistName}</strong>
                </p>
                <div className="mt-3 flex items-center gap-2 border border-[#E5E0D8] bg-[#FFFFFF] px-3 py-2">
                  <span className="font-mono text-xs text-[#1C1A17]">
                    {payModalBooking.specialistUpiId}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyUpi(payModalBooking.specialistUpiId)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A6B2F] hover:text-[#7D5422]"
                  >
                    {copiedUpi ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-4 w-full text-left">
                  <label
                    htmlFor="utr-reference"
                    className="block text-[11px] font-medium text-[#5C564E]"
                  >
                    UPI UTR / Reference Number (Optional)
                  </label>
                  <input
                    id="utr-reference"
                    type="text"
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value)}
                    placeholder="e.g. 432891045612"
                    className="mt-1 w-full border border-[#D8D2C8] bg-[#FFFFFF] px-3 py-2 font-mono text-xs text-[#1C1A17] placeholder:font-sans placeholder:text-[#9A948A]"
                  />
                </div>
              </div>
            ) : (
              <div className="mt-5 border border-[#E5E0D8] bg-[#F8F7F4] p-5">
                <p className="text-sm font-semibold text-[#1C1A17]">
                  Direct Cash Settlement with {payModalBooking.specialistName}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5C564E]">
                  Hand the exact cash total directly to {payModalBooking.specialistName} (
                  <span className="font-mono">{payModalBooking.specialistCode}</span>) after
                  completing your room-by-room inspection, then confirm below to record your digital
                  receipt.
                </p>
              </div>
            )}

            {/* Direct Appreciation Tip to Specialist */}
            <div className="mt-5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-[#1C1A17]">
                  Add Appreciation Tip for {payModalBooking.specialistName}
                </span>
                <span className="text-[11px] text-[#5C564E]">100% goes to specialist</span>
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-2">
                {TIP_OPTIONS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTipAmount(amt)}
                    className={`border py-2 font-mono text-xs font-medium tabular-nums transition-colors ${
                      tipAmount === amt
                        ? 'border-[#1C1A17] bg-[#1C1A17] text-[#F8F7F4]'
                        : 'border-[#E5E0D8] bg-[#FFFFFF] text-[#1C1A17] hover:border-[#9A6B2F]'
                    }`}
                  >
                    {amt === 0 ? 'No Tip' : `+₹${amt}`}
                  </button>
                ))}
              </div>
            </div>

            {/* Settlement Total & Confirm */}
            <div className="mt-6 border-t border-[#E5E0D8] pt-5">
              <div className="flex items-baseline justify-between text-xs text-[#5C564E]">
                <span>Service Tariff</span>
                <span className="font-mono tabular-nums">{formatINR(payModalBooking.subtotal)}</span>
              </div>
              {tipAmount > 0 && (
                <div className="mt-1 flex items-baseline justify-between text-xs text-[#5C564E]">
                  <span>Direct Tip to {payModalBooking.specialistName}</span>
                  <span className="font-mono tabular-nums">{formatINR(tipAmount)}</span>
                </div>
              )}
              <div className="mt-2.5 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-[#1C1A17]">Total to Settle</span>
                <span className="font-mono text-2xl font-medium text-[#1C1A17] tabular-nums">
                  {formatINR(payModalBooking.subtotal + tipAmount)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleConfirmProPayment}
                className="mt-5 w-full rounded-sm bg-[#9A6B2F] px-5 py-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#7D5422]"
              >
                Confirm Payment of {formatINR(payModalBooking.subtotal + tipAmount)} to{' '}
                {payModalBooking.specialistName}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Reschedule Slot */}
      {rescheduleBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reschedule-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setRescheduleBooking(null)}
        >
          <div
            className="w-full max-w-lg border border-[#E5E0D8] bg-[#FFFFFF] p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D8] pb-4">
              <div>
                <p className="text-xs text-[#9A6B2F]">Free Slot Reschedule</p>
                <h3
                  id="reschedule-modal-title"
                  className="mt-1 font-serif text-2xl font-medium text-[#1C1A17]"
                >
                  Choose a New Arrival Window
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleBooking(null)}
                aria-label="Close reschedule modal"
                className="inline-flex h-9 w-9 items-center justify-center border border-[#E5E0D8] text-[#5C564E] hover:text-[#1C1A17]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1A17]">
                <Calendar className="h-3.5 w-3.5 text-[#9A6B2F]" aria-hidden="true" />
                <span>Select Date</span>
              </p>
              <div className="mt-2.5 grid grid-cols-5 gap-2">
                {upcomingDates.slice(0, 5).map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setNewDateIso(d.iso)}
                    className={`border py-2 text-center transition-colors ${
                      newDateIso === d.iso
                        ? 'border-[#9A6B2F] bg-[#9A6B2F] text-white'
                        : 'border-[#E5E0D8] text-[#1C1A17] hover:border-[#1C1A17]'
                    }`}
                  >
                    <span className="block text-[10px]">{d.weekday}</span>
                    <span className="block font-mono text-sm font-medium tabular-nums">
                      {d.dayNum} {d.monthShort}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold text-[#1C1A17]">Select Arrival Slot</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setNewSlotId(slot.id)}
                    className={`border px-3.5 py-2.5 text-left transition-colors ${
                      newSlotId === slot.id
                        ? 'border-[#1C1A17] bg-[#1C1A17] text-[#F8F7F4]'
                        : 'border-[#E5E0D8] text-[#1C1A17] hover:border-[#9A6B2F]'
                    }`}
                  >
                    <span className="block font-mono text-xs font-medium tabular-nums">
                      {slot.timeLabel}
                    </span>
                    <span
                      className={`block text-[11px] ${
                        newSlotId === slot.id ? 'text-[#D6D0C6]' : 'text-[#5C564E]'
                      }`}
                    >
                      {slot.windowLabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-[#E5E0D8] pt-5">
              <button
                type="button"
                onClick={() => setRescheduleBooking(null)}
                className="rounded-sm border border-[#E5E0D8] px-4 py-2.5 text-xs font-medium text-[#5C564E] hover:text-[#1C1A17]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReschedule}
                className="rounded-sm bg-[#9A6B2F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#7D5422]"
              >
                Update Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Digital Invoice / Receipt Viewer */}
      {receiptBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setReceiptBooking(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto border border-[#E5E0D8] bg-[#FFFFFF] p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D8] pb-4">
              <div>
                <p className="font-serif text-2xl font-semibold text-[#1C1A17]">
                  Amardeep Cleaning &amp; Service
                </p>
                <p id="receipt-modal-title" className="mt-0.5 text-xs text-[#5C564E]">
                  Service Dispatch Receipt · <span className="font-mono">{receiptBooking.id}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptBooking(null)}
                aria-label="Close receipt modal"
                className="inline-flex h-9 w-9 items-center justify-center border border-[#E5E0D8] text-[#5C564E] hover:text-[#1C1A17]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-5 space-y-3 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-[#5C564E]">Customer</dt>
                <dd className="font-medium text-[#1C1A17] text-right">
                  {receiptBooking.customerName} ({receiptBooking.customerPhone})
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5C564E]">Address</dt>
                <dd className="text-[#1C1A17] text-right max-w-xs">
                  {receiptBooking.addressLine}, {receiptBooking.cityPincode}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5C564E]">Reserved Slot</dt>
                <dd className="font-mono text-[#1C1A17] text-right tabular-nums">
                  {receiptBooking.dateFormatted} · {receiptBooking.slotLabel}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5C564E]">Assigned Specialist</dt>
                <dd className="text-right">
                  <span className="block font-medium text-[#1C1A17]">
                    {receiptBooking.specialistName} ({receiptBooking.specialistCode})
                  </span>
                  <span className="font-mono text-[11px] text-[#9A6B2F]">
                    {receiptBooking.specialistUpiId}
                  </span>
                </dd>
              </div>
              <div className="border-t border-[#E5E0D8] pt-3">
                <dt className="text-[#5C564E]">Treatments</dt>
                <dd className="mt-1 font-medium text-[#1C1A17]">
                  {receiptBooking.serviceNames.join(' · ')}
                </dd>
                {receiptBooking.addOnNames.length > 0 && (
                  <dd className="mt-1 text-[#5C564E]">
                    Add-ons: {receiptBooking.addOnNames.join(' · ')}
                  </dd>
                )}
              </div>
              <div className="flex justify-between gap-4 border-t border-[#E5E0D8] pt-3">
                <dt className="text-[#5C564E]">Service Tariff (GST Inclusive)</dt>
                <dd className="font-mono text-sm font-medium text-[#1C1A17] tabular-nums">
                  {formatINR(receiptBooking.subtotal)}
                </dd>
              </div>
              {receiptBooking.tipAmount > 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[#5C564E]">Direct Specialist Tip</dt>
                  <dd className="font-mono text-sm text-[#1C1A17] tabular-nums">
                    {formatINR(receiptBooking.tipAmount)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4 border-t border-[#E5E0D8] pt-3">
                <dt className="font-semibold text-[#1C1A17]">Payment Status</dt>
                <dd className="font-semibold text-[#9A6B2F] text-right">
                  {getPaymentStatusLabel(receiptBooking)}
                </dd>
              </div>
              {receiptBooking.paymentReference && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[#5C564E]">Reference</dt>
                  <dd className="font-mono text-[#1C1A17]">{receiptBooking.paymentReference}</dd>
                </div>
              )}
            </dl>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#E5E0D8] pt-5">
              <button
                type="button"
                onClick={() => handleDownloadReceipt(receiptBooking)}
                className="inline-flex items-center gap-2 rounded-sm bg-[#1C1A17] px-4 py-2.5 text-xs font-semibold text-[#F8F7F4] transition-colors hover:bg-[#9A6B2F]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
