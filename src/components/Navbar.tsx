import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { AnimatePresence, cta, EASE_OUT, motion, spring, tap } from './motion';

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
    <motion.header
      initial={{ y: -64, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
      className="sticky top-0 z-40 border-b border-[#E5E0D8] bg-[#F8F7F4]/95 backdrop-blur-sm"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-5 sm:px-8">
        <a
          href="#top"
          className="shrink-0 font-serif text-2xl font-semibold tracking-tight whitespace-nowrap text-[#1C1A17]"
        >
          Amardeep Cleaning
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-8 text-sm font-medium text-[#5C564E] md:flex">
          {navItems.map((item) => (
            <motion.a
              key={item.href}
              href={item.href}
              initial="rest"
              animate="rest"
              whileHover="hover"
              variants={{ rest: { color: '#5C564E' }, hover: { color: '#1C1A17' } }}
              transition={{ duration: 0.2 }}
              className="relative shrink-0 py-1 whitespace-nowrap"
            >
              {item.label}
              <motion.span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-px w-full origin-left bg-[#9A6B2F]"
                variants={{ rest: { scaleX: 0 }, hover: { scaleX: 1 } }}
                transition={{ duration: 0.25, ease: EASE_OUT }}
              />
            </motion.a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <motion.button
            type="button"
            onClick={onBookSlotClick}
            {...cta({ backgroundColor: '#1C1A17' }, { backgroundColor: '#9A6B2F' })}
            className="hidden shrink-0 items-center justify-center rounded-sm bg-[#1C1A17] px-5 py-2.5 text-xs font-semibold tracking-wide whitespace-nowrap text-[#F8F7F4] sm:inline-flex"
          >
            Book a Slot
          </motion.button>

          <motion.button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            {...tap({ borderColor: '#1C1A17' })}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#E5E0D8] text-[#1C1A17] md:hidden"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={mobileMenuOpen ? 'close' : 'open'}
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="inline-flex"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {mobileMenuOpen && (
          <motion.div
            key="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            className="overflow-hidden border-t border-[#E5E0D8] bg-[#F8F7F4] md:hidden"
          >
            <motion.nav
              aria-label="Mobile"
              className="flex flex-col gap-3 px-5 py-4"
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } } }}
            >
              {navItems.map((item) => (
                <motion.a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0 } }}
                  transition={spring}
                  className="border-b border-[#E5E0D8]/70 py-2 text-sm font-medium text-[#1C1A17] last:border-b-0"
                >
                  {item.label}
                </motion.a>
              ))}
              <motion.button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onBookSlotClick();
                }}
                variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
                whileTap={{ scale: 0.97 }}
                className="mt-2 w-full rounded-sm bg-[#1C1A17] px-5 py-3 text-xs font-semibold tracking-wide text-[#F8F7F4]"
              >
                Book a Slot
              </motion.button>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
