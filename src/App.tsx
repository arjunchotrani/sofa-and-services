import { useCallback, useEffect, useState } from 'react';
import { BookingsHub } from './components/BookingsHub';
import { BookingStudio } from './components/BookingStudio';
import { CraftsmanshipSection } from './components/CraftsmanshipSection';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { ServiceCatalog } from './components/ServiceCatalog';
import { api, loadRefs, saveRefs } from './lib/api';
import { hasSlotStarted } from './lib/schedule';
import type {
  AvailabilityMap,
  BookingRecord,
  BookingRef,
  BookingRequest,
  SettlementMode,
} from './types/booking';

const AVAILABILITY_REFRESH_MS = 60_000;

export default function App() {
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(['sofa-deep-shampoo']);
  const [refs, setRefs] = useState<BookingRef[]>(() => loadRefs());
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [availability, setAvailability] = useState<AvailabilityMap | null>(null);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [latestBookingId, setLatestBookingId] = useState<string | null>(null);

  const refreshAvailability = useCallback(async () => {
    try {
      setAvailability(await api.availability());
      setAvailabilityError(null);
    } catch (err) {
      setAvailabilityError((err as Error).message);
    }
  }, []);

  // Live availability (other customers book too), refreshed every minute.
  useEffect(() => {
    // Fetching from the server is a genuine external sync; state is set after the response.
    // oxlint-disable-next-line react/set-state-in-effect
    void refreshAvailability();
    const timer = setInterval(refreshAvailability, AVAILABILITY_REFRESH_MS);
    return () => clearInterval(timer);
  }, [refreshAvailability]);

  // Load this browser's bookings from the server (status may have changed, e.g. payment confirmed).
  useEffect(() => {
    saveRefs(refs);
    if (refs.length === 0) return;
    let cancelled = false;
    api
      .lookup(refs)
      .then(({ bookings: list }) => {
        if (cancelled) return;
        const order = new Map(refs.map((r, i) => [r.id, i]));
        setBookings(list.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)));
      })
      .catch(() => {
        /* keep whatever is on screen; next action will retry */
      });
    return () => {
      cancelled = true;
    };
  }, [refs]);

  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleToggleService = (serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId]
    );
  };

  const handleSelectServiceForBooking = (serviceId: string) => {
    setSelectedServiceIds((prev) => (prev.includes(serviceId) ? prev : [...prev, serviceId]));
    scrollToSection('book');
  };

  const replaceBooking = (updated: BookingRecord) =>
    setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));

  const refFor = (id: string): BookingRef => {
    const ref = refs.find((r) => r.id === id);
    if (!ref) throw new Error('This booking was made on another device.');
    return ref;
  };

  const handleCreateBooking = async (request: BookingRequest) => {
    try {
      const { booking, token } = await api.createBooking(request);
      setBookings((prev) => [booking, ...prev]);
      setRefs((prev) => [{ id: booking.id, token }, ...prev]);
      setLatestBookingId(booking.id);
      requestAnimationFrame(() => scrollToSection('bookings'));
    } finally {
      void refreshAvailability();
    }
  };

  const handleReportPayment = async (
    bookingId: string,
    payload: { mode: SettlementMode; tipAmount: number; utr: string }
  ) => {
    const { booking } = await api.reportPayment(refFor(bookingId), payload.mode, payload.tipAmount, payload.utr);
    replaceBooking(booking);
  };

  const handleRescheduleBooking = async (bookingId: string, dateIso: string, slotId: string) => {
    try {
      const { booking } = await api.reschedule(refFor(bookingId), dateIso, slotId);
      replaceBooking(booking);
    } finally {
      void refreshAvailability();
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    try {
      const { booking } = await api.cancel(refFor(bookingId));
      replaceBooking(booking);
    } finally {
      void refreshAvailability();
    }
  };

  const handleForgetBooking = (bookingId: string) => {
    setRefs((prev) => prev.filter((r) => r.id !== bookingId));
  };

  // Only bookings still referenced on this device ("Remove from this device" drops the ref).
  const myBookings = bookings.filter((b) => refs.some((r) => r.id === b.id));

  const upcomingCount = myBookings.filter(
    (b) => b.status === 'confirmed' && !hasSlotStarted(b.dateIso, b.slotId)
  ).length;

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1C1A17]">
      <Navbar activeBookingCount={upcomingCount} onBookSlotClick={() => scrollToSection('book')} />

      <main>
        <Hero onReserveClick={() => scrollToSection('book')} />

        <ServiceCatalog
          selectedServiceIds={selectedServiceIds}
          onSelectServiceForBooking={handleSelectServiceForBooking}
          onToggleServiceInBooking={handleToggleService}
        />

        <BookingStudio
          selectedServiceIds={selectedServiceIds}
          onToggleService={handleToggleService}
          availability={availability}
          availabilityError={availabilityError}
          onRetryAvailability={refreshAvailability}
          onCreateBooking={handleCreateBooking}
        />

        <BookingsHub
          bookings={myBookings}
          availability={availability}
          latestBookingId={latestBookingId}
          onReportPayment={handleReportPayment}
          onRescheduleBooking={handleRescheduleBooking}
          onCancelBooking={handleCancelBooking}
          onForgetBooking={handleForgetBooking}
          onBookNewClick={() => scrollToSection('book')}
        />

        <CraftsmanshipSection onBookSlotClick={() => scrollToSection('book')} />
      </main>
    </div>
  );
}
