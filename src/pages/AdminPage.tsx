import { Loader2, LogOut, MessageCircle, Phone, RefreshCw } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { formatINR } from '../data/catalog';
import { api, ApiRequestError } from '../lib/api';
import { hasSlotStarted, istTodayIso } from '../lib/schedule';
import type { BookingRecord, SettlementMode } from '../types/booking';
import { AnimatePresence, cta, EASE_OUT, motion, SegmentedTabs, Spinner, tap } from '../components/motion';

const PASSWORD_KEY = 'amardeep_admin_pw';
type View = 'today' | 'upcoming' | 'payments' | 'all';

function paymentText(b: BookingRecord) {
  if (b.status === 'cancelled') return 'Cancelled';
  if (b.paymentStatus === 'paid') return `Paid ${formatINR(b.totalPaid)} (${b.settlementMode === 'cash' ? 'cash' : 'UPI'})`;
  if (b.paymentStatus === 'reported') {
    return `Customer reports ${formatINR(b.totalPaid)} by ${b.settlementMode === 'cash' ? 'cash' : 'UPI'} — verify`;
  }
  return `Due ${formatINR(b.subtotal)}`;
}

export function AdminPage() {
  const [password, setPassword] = useState(() => sessionStorage.getItem(PASSWORD_KEY) ?? '');
  const [input, setInput] = useState('');
  const [bookings, setBookings] = useState<BookingRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<View>('today');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (pw: string) => {
    setLoading(true);
    setError(null);
    try {
      const { bookings: list } = await api.admin.list(pw);
      setBookings(list);
      sessionStorage.setItem(PASSWORD_KEY, pw);
      setPassword(pw);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        sessionStorage.removeItem(PASSWORD_KEY);
        setPassword('');
      }
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Auto sign-in with the password saved for this browser tab (fetch on mount).
    // oxlint-disable-next-line react/set-state-in-effect
    if (password) void load(password);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const logout = () => {
    sessionStorage.removeItem(PASSWORD_KEY);
    setPassword('');
    setBookings(null);
  };

  const act = async (b: BookingRecord, action: 'mark-paid' | 'reject-payment' | 'cancel', mode?: SettlementMode) => {
    if (action === 'cancel' && !confirm(`Cancel booking ${b.id} for ${b.customerName}?`)) return;
    setBusyId(b.id);
    setError(null);
    try {
      const { booking } = await api.admin.update(password, b.id, { action, mode });
      setBookings((prev) => prev?.map((x) => (x.id === booking.id ? booking : x)) ?? null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const today = istTodayIso();
  const visible = useMemo(() => {
    const list = bookings ?? [];
    switch (view) {
      case 'today':
        return list.filter((b) => b.dateIso === today && b.status !== 'cancelled');
      case 'upcoming':
        return list.filter((b) => b.status === 'confirmed' && !hasSlotStarted(b.dateIso, b.slotId));
      case 'payments':
        return list.filter((b) => b.status === 'confirmed' && (b.paymentStatus === 'reported' || hasSlotStarted(b.dateIso, b.slotId)));
      default:
        return [...list].reverse();
    }
  }, [bookings, view, today]);

  if (!password || !bookings) {
    const submit = (e: FormEvent) => {
      e.preventDefault();
      if (input.trim()) void load(input.trim());
    };
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7F4] p-6 text-[#1C1A17]">
        <motion.form
          onSubmit={submit}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="w-full max-w-sm border border-[#E5E0D8] bg-white p-8"
        >
          <h1 className="font-serif text-3xl font-medium">Bookings Admin</h1>
          <p className="mt-1 text-xs text-[#5C564E]">Amardeep Cleaning &amp; Service</p>
          <label htmlFor="admin-pw" className="mt-6 block text-xs font-medium">
            Admin password
          </label>
          <input
            id="admin-pw"
            type="password"
            autoComplete="current-password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="mt-1.5 w-full border border-[#D8D2C8] px-3.5 py-2.5 text-sm"
          />
          <AnimatePresence>
            {error && (
              <motion.p
                key={error}
                role="alert"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto', x: [0, -5, 5, -2, 2, 0] }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.35 }}
                className="mt-3 overflow-hidden text-xs text-[#9A3412]"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>
          <motion.button
            type="submit"
            disabled={loading}
            {...cta({ backgroundColor: '#1C1A17', opacity: loading ? 0.7 : 1 }, { backgroundColor: '#9A6B2F' }, { disabled: loading, lift: true })}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[#1C1A17] px-5 py-3 text-xs font-semibold text-white"
          >
            {loading && (
              <Spinner>
                <Loader2 className="h-3.5 w-3.5" />
              </Spinner>
            )}
            Sign in
          </motion.button>
        </motion.form>
      </div>
    );
  }

  const reportedCount = bookings.filter((b) => b.status === 'confirmed' && b.paymentStatus === 'reported').length;

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1C1A17]">
      <header className="border-b border-[#E5E0D8] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div>
            <h1 className="font-serif text-2xl font-medium">Bookings Admin</h1>
            <p className="text-xs text-[#5C564E]">Today (IST): {today}</p>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              onClick={() => void load(password)}
              {...cta({ borderColor: '#E5E0D8' }, { borderColor: '#1C1A17' })}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#E5E0D8] px-3 py-2 text-xs font-medium"
            >
              <motion.span
                className="inline-flex"
                animate={loading ? { rotate: 360 } : { rotate: 0 }}
                transition={loading ? { repeat: Infinity, ease: 'linear', duration: 0.9 } : { duration: 0 }}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              </motion.span>{' '}
              Refresh
            </motion.button>
            <motion.button
              type="button"
              onClick={logout}
              {...cta({ borderColor: '#E5E0D8' }, { borderColor: '#1C1A17' })}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#E5E0D8] px-3 py-2 text-xs font-medium"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Sign out
            </motion.button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8">
        <SegmentedTabs
          ariaLabel="Booking views"
          layoutId="admin-view"
          value={view}
          onChange={setView}
          className="flex-wrap"
          items={[
            { id: 'today', label: 'Today' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'payments', label: `Payments to check${reportedCount ? ` (${reportedCount})` : ''}` },
            { id: 'all', label: `All (${bookings.length})` },
          ]}
        />

        <AnimatePresence>
          {error && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-4 border border-[#C69C63]/60 bg-[#FBF5EC] px-4 py-3 text-xs text-[#7D5422]"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        {visible.length === 0 ? (
          <p className="mt-8 text-sm text-[#5C564E]">No bookings in this view.</p>
        ) : (
          <div className="mt-6 overflow-x-auto border border-[#E5E0D8] bg-white">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="border-b border-[#E5E0D8] bg-[#F8F7F4] text-[11px] text-[#5C564E]">
                <tr>
                  <th className="px-4 py-3 font-semibold">When (IST)</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Job</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody key={view}>
                {visible.map((b, i) => {
                  const digits = b.customerPhone.replace(/\D/g, '');
                  const working = busyId === b.id;
                  return (
                    <motion.tr
                      key={b.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: b.status === 'cancelled' ? 0.55 : 1, y: 0 }}
                      transition={{ duration: 0.3, delay: Math.min(i, 12) * 0.035 }}
                      className="border-b border-[#E5E0D8] align-top last:border-0"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium">{b.dateFormatted}</p>
                        <p className="font-mono text-[#5C564E]">{b.slotLabel}</p>
                        <p className="mt-1 font-mono text-[11px] text-[#9A6B2F]">{b.id}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{b.customerName}</p>
                        <p className="text-[#5C564E]">
                          {b.addressLine}, {b.city} {b.pincode}
                        </p>
                        <p className="mt-1 flex gap-3">
                          <a href={`tel:+${digits}`} className="inline-flex items-center gap-1 font-mono text-[#1C1A17] underline">
                            <Phone className="h-3 w-3" aria-hidden="true" /> {b.customerPhone}
                          </a>
                          <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                            <MessageCircle className="h-3 w-3" aria-hidden="true" /> WhatsApp
                          </a>
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{b.serviceNames.join(' + ')}</p>
                        <p className="text-[#5C564E]">{b.propertyTierLabel}</p>
                        {b.addOnNames.length > 0 && <p className="text-[#5C564E]">+ {b.addOnNames.join(', ')}</p>}
                        {b.surfaceNotes && <p className="mt-1 italic text-[#5C564E]">“{b.surfaceNotes}”</p>}
                        <p className="mt-1">
                          {b.specialistName} <span className="font-mono text-[#5C564E]">{b.specialistCode}</span>
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className={b.paymentStatus === 'reported' && b.status === 'confirmed' ? 'font-semibold text-[#9A6B2F]' : ''}>
                          {paymentText(b)}
                        </p>
                        {b.paymentReference && <p className="font-mono text-[#5C564E]">{b.paymentReference}</p>}
                      </td>
                      <td className="px-4 py-3">
                        {b.status === 'confirmed' && (
                          <div className="flex flex-col items-start gap-1.5">
                            {b.paymentStatus === 'reported' ? (
                              <>
                                <motion.button type="button" {...tap()} disabled={working} onClick={() => void act(b, 'mark-paid')} className="rounded-sm bg-[#1C1A17] px-3 py-1.5 font-semibold text-white disabled:opacity-60">
                                  Confirm received
                                </motion.button>
                                <motion.button type="button" {...tap()} disabled={working} onClick={() => void act(b, 'reject-payment')} className="underline disabled:opacity-60">
                                  Not received
                                </motion.button>
                              </>
                            ) : (
                              <>
                                <motion.button type="button" {...tap()} disabled={working} onClick={() => void act(b, 'mark-paid', 'cash')} className="rounded-sm bg-[#1C1A17] px-3 py-1.5 font-semibold text-white disabled:opacity-60">
                                  Paid in cash
                                </motion.button>
                                <motion.button type="button" {...tap()} disabled={working} onClick={() => void act(b, 'mark-paid', 'upi')} className="rounded-sm border border-[#1C1A17] px-3 py-1.5 font-semibold disabled:opacity-60">
                                  Paid by UPI
                                </motion.button>
                              </>
                            )}
                            <motion.button type="button" {...tap()} disabled={working} onClick={() => void act(b, 'cancel')} className="text-[#9A3412] underline disabled:opacity-60">
                              Cancel booking
                            </motion.button>
                          </div>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
