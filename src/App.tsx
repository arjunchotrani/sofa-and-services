import { useEffect, useState } from 'react';
import { BookingsHub } from './components/BookingsHub';
import { BookingStudio } from './components/BookingStudio';
import { CraftsmanshipSection } from './components/CraftsmanshipSection';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { ServiceCatalog } from './components/ServiceCatalog';
import { BookingRecord, ProSettlementMode } from './types/booking';

const STORAGE_KEY = 'amardeep_cleaning_bookings_v1';

function loadStoredBookings(): BookingRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([
    'sofa-deep-shampoo',
  ]);
  const [bookings, setBookings] = useState<BookingRecord[]>(() => loadStoredBookings());
  const [latestBookingId, setLatestBookingId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    } catch {
      // Ignore storage quota errors in restricted iframe modes
    }
  }, [bookings]);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleToggleService = (serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const handleSelectServiceForBooking = (serviceId: string) => {
    setSelectedServiceIds((prev) => (prev.includes(serviceId) ? prev : [...prev, serviceId]));
    scrollToSection('book');
  };

  const handleCreateBooking = (newBooking: BookingRecord) => {
    setBookings((prev) => [newBooking, ...prev]);
    setLatestBookingId(newBooking.id);
    requestAnimationFrame(() => {
      scrollToSection('bookings');
    });
  };

  const handleSettlePaymentToPro = (
    bookingId: string,
    payload: {
      settlementMode: ProSettlementMode;
      tipAmount: number;
      paymentReference: string;
    }
  ) => {
    const nowIso = new Date().toISOString();
    setBookings((prev) =>
      prev.map((item) => {
        if (item.id !== bookingId) return item;
        return {
          ...item,
          tipAmount: payload.tipAmount,
          totalPaid: item.subtotal + payload.tipAmount,
          paymentStatus: 'paid-to-pro',
          settlementMode: payload.settlementMode,
          paymentReference: payload.paymentReference,
          paidAt: nowIso,
          status: 'completed',
        };
      })
    );
  };

  const handleRescheduleBooking = (
    bookingId: string,
    dateIso: string,
    dateFormatted: string,
    slotId: string,
    slotLabel: string
  ) => {
    setBookings((prev) =>
      prev.map((item) =>
        item.id === bookingId
          ? { ...item, dateIso, dateFormatted, slotId, slotLabel }
          : item
      )
    );
  };

  const handleCancelBooking = (bookingId: string) => {
    setBookings((prev) =>
      prev.map((item) =>
        item.id === bookingId ? { ...item, status: 'cancelled' } : item
      )
    );
  };

  const activeBookingCount = bookings.filter((b) => b.status === 'confirmed').length;

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1C1A17]">
      <Navbar
        activeBookingCount={activeBookingCount}
        onBookSlotClick={() => scrollToSection('book')}
      />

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
          existingBookings={bookings}
          onCreateBooking={handleCreateBooking}
        />

        <BookingsHub
          bookings={bookings}
          latestBookingId={latestBookingId}
          onSettlePaymentToPro={handleSettlePaymentToPro}
          onRescheduleBooking={handleRescheduleBooking}
          onCancelBooking={handleCancelBooking}
          onBookNewClick={() => scrollToSection('book')}
        />

        <CraftsmanshipSection onBookSlotClick={() => scrollToSection('book')} />
      </main>
    </div>
  );
}
