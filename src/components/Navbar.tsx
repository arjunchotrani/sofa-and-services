import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface NavbarProps {
  activeBookingCount: number;
  onBookSlotClick: () => void;
}

export function Navbar({ activeBookingCount, onBookSlotClick }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'Services', href: '#services' },
    { label: 'Book Slot', href: '#book' },
    {
      label: activeBookingCount > 0 ? `My Bookings (${activeBookingCount})` : 'My Bookings',
      href: '#bookings',
    },
    { label: 'Standards', href: '#standards' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E0D8] bg-[#F8F7F4]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="font-serif text-2xl font-semibold tracking-tight text-[#1C1A17] whitespace-nowrap shrink-0"
        >
          Amardeep Cleaning
        </a>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#5C564E]"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1C1A17] after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-[#9A6B2F] after:transition-all after:duration-200 hover:after:w-full"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBookSlotClick}
            className="hidden sm:inline-flex items-center justify-center rounded-sm bg-[#1C1A17] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#F8F7F4] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#9A6B2F]"
          >
            Book a Slot
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#E5E0D8] text-[#1C1A17] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#E5E0D8] bg-[#F8F7F4] px-5 py-4 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-3">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm font-medium text-[#1C1A17] border-b border-[#E5E0D8]/70 last:border-b-0"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onBookSlotClick();
              }}
              className="mt-2 w-full rounded-sm bg-[#1C1A17] px-5 py-3 text-xs font-semibold tracking-wide text-[#F8F7F4] transition-colors hover:bg-[#9A6B2F]"
            >
              Book a Slot
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
