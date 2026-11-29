import type { ReactNode } from 'react';
import { BUSINESS, SHOW_TESTIMONIALS, telHref } from '../config/business';
import { CLIENT_TESTIMONIALS, CRAFTSMANSHIP_PRINCIPLES } from '../data/catalog';
import { cta, fadeUp, interactive, motion, Reveal, Stagger } from './motion';

const CURRENT_YEAR = new Date().getFullYear();

interface CraftsmanshipSectionProps {
  onBookSlotClick: () => void;
}

/** Footer link: colour fades in and the text nudges right on hover. */
function FooterLink({
  href,
  children,
  color = '#A8A095',
  className = '',
}: {
  href: string;
  children: ReactNode;
  color?: string;
  className?: string;
}) {
  return (
    <motion.a
      href={href}
      initial={false}
      animate={{ color, x: 0 }}
      whileHover={{ color: '#F8F7F4', x: 2 }}
      transition={interactive}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.a>
  );
}

export function CraftsmanshipSection({ onBookSlotClick }: CraftsmanshipSectionProps) {
  return (
    <>
      <section id="standards" className="border-b border-[#E5E0D8] bg-[#FFFFFF] py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <p className="text-xs font-medium text-[#9A6B2F]">Upholstery Craft &amp; Standards</p>
              <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#1C1A17] sm:text-4xl">
                Built for fine upholstery, deep cushion loft, and lasting sofa repairs.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#5C564E]">
                Designer bouclé, Belgian linen, velvet, and full-grain leather sofas are easily
                ruined by harsh wet soaking or hasty repairs. Amardeep trains its technicians in
                fabric chemistry and upholstery carpentry first—and lets you sit, inspect, and
                verify every cushion before you pay.
              </p>

              <motion.button
                type="button"
                onClick={onBookSlotClick}
                {...cta({ backgroundColor: '#1C1A17' }, { backgroundColor: '#9A6B2F' })}
                className="mt-8 shrink-0 rounded-sm bg-[#1C1A17] px-5 py-3 text-xs font-semibold tracking-wide whitespace-nowrap text-[#F8F7F4]"
              >
                Reserve Your Next Slot
              </motion.button>
            </Reveal>

            <Stagger className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:col-span-7" stagger={0.12}>
              {CRAFTSMANSHIP_PRINCIPLES.map((item) => (
                <motion.div key={item.index} variants={fadeUp} className="relative pt-5">
                  {/* top rule draws in from the left */}
                  <motion.span
                    aria-hidden="true"
                    className="absolute top-0 left-0 h-px w-full origin-left bg-[#E5E0D8]"
                    variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.8, ease: 'easeOut' } } }}
                  />
                  <span className="font-mono text-xs text-[#9A6B2F]">{item.index}</span>
                  <h3 className="mt-2 font-serif text-2xl font-medium text-[#1C1A17]">{item.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#5C564E]">{item.detail}</p>
                </motion.div>
              ))}
            </Stagger>
          </div>

          {/* Client reviews — hidden until real ones are added (VITE_SHOW_TESTIMONIALS) */}
          {SHOW_TESTIMONIALS && CLIENT_TESTIMONIALS.length > 0 && (
            <div className="mt-16 border-t border-[#E5E0D8] pt-12">
              <Reveal>
                <p className="text-xs font-medium text-[#5C564E]">What Our Clients Say</p>
              </Reveal>
              <Stagger className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2" stagger={0.15}>
                {CLIENT_TESTIMONIALS.map((item) => (
                  <motion.blockquote
                    key={item.author}
                    variants={fadeUp}
                    whileHover={{ y: -4 }}
                    transition={interactive}
                    className="flex flex-col justify-between border border-[#E5E0D8] bg-[#F8F7F4] p-7"
                  >
                    <p className="text-[15px] leading-relaxed text-[#1C1A17]">“{item.quote}”</p>
                    <footer className="mt-6 flex flex-wrap items-end justify-between gap-3 border-t border-[#E5E0D8] pt-4">
                      <div>
                        <p className="text-sm font-semibold text-[#1C1A17]">{item.author}</p>
                        <p className="text-xs text-[#5C564E]">{item.role}</p>
                      </div>
                      <span className="font-mono text-xs text-[#9A6B2F] tabular-nums">{item.metric}</span>
                    </footer>
                  </motion.blockquote>
                ))}
              </Stagger>
            </div>
          )}
        </div>
      </section>

      <footer className="bg-[#1C1A17] text-[#D6D0C6]">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
          <Stagger className="grid grid-cols-1 gap-10 md:grid-cols-12" stagger={0.1}>
            <motion.div variants={fadeUp} className="md:col-span-5">
              <p className="font-serif text-2xl font-medium text-[#F8F7F4]">Amardeep Cleaning &amp; Service</p>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#A8A095]">
                Specialist sofa deep cleaning, cushion &amp; pillow sanitization, high-density foam
                replacement, recliner repair, and upholstery restoration across Surat and Gujarat.
              </p>
            </motion.div>

            <motion.div variants={fadeUp} className="md:col-span-3">
              <p className="text-xs font-semibold text-[#F8F7F4]">Navigation</p>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <FooterLink href="#services">Service Catalog</FooterLink>
                </li>
                <li>
                  <FooterLink href="#book">Book a Slot</FooterLink>
                </li>
                <li>
                  <FooterLink href="#bookings">My Bookings</FooterLink>
                </li>
                <li>
                  <FooterLink href="#standards">Upholstery &amp; Repair Standards</FooterLink>
                </li>
              </ul>
            </motion.div>

            <motion.div variants={fadeUp} className="md:col-span-4">
              <p className="text-xs font-semibold text-[#F8F7F4]">Service Dispatch Desk</p>
              {BUSINESS.address && <p className="mt-3 text-xs leading-relaxed text-[#A8A095]">{BUSINESS.address}</p>}
              {(BUSINESS.phone || BUSINESS.email) && (
                <p className="mt-2 flex flex-wrap gap-x-2 font-mono text-xs tabular-nums">
                  {BUSINESS.phone && (
                    <FooterLink href={telHref(BUSINESS.phone)} color="#C69C63">
                      {BUSINESS.phone}
                    </FooterLink>
                  )}
                  {BUSINESS.phone && BUSINESS.email && (
                    <span aria-hidden="true" className="text-[#C69C63]">
                      ·
                    </span>
                  )}
                  {BUSINESS.email && (
                    <FooterLink href={`mailto:${BUSINESS.email}`} color="#C69C63">
                      {BUSINESS.email}
                    </FooterLink>
                  )}
                </p>
              )}
              <p className="mt-1 text-xs text-[#A8A095]">{BUSINESS.hours}</p>
            </motion.div>
          </Stagger>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#2E2A25] pt-6 text-xs text-[#8C8479]">
            <p>© {CURRENT_YEAR} Amardeep Cleaning &amp; Service. All rights reserved.</p>
            <p>
              Zero-Advance Slot Reservations · Pay After Service ·{' '}
              <FooterLink href="/privacy" color="#8C8479" className="underline underline-offset-2">
                Privacy Notice
              </FooterLink>
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
