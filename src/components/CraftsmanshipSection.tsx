import { CLIENT_TESTIMONIALS, CRAFTSMANSHIP_PRINCIPLES } from '../data/catalog';

interface CraftsmanshipSectionProps {
  onBookSlotClick: () => void;
}

export function CraftsmanshipSection({ onBookSlotClick }: CraftsmanshipSectionProps) {
  return (
    <>
      <section id="standards" className="border-b border-[#E5E0D8] bg-[#FFFFFF] py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Left Editorial Narrative */}
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#9A6B2F]">Upholstery Craft &amp; Standards</p>
              <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#1C1A17] sm:text-4xl">
                Built for fine upholstery, deep cushion loft, and lasting sofa repairs.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#5C564E]">
                Designer bouclé, Belgian linen, velvet, and full-grain leather sofas are easily
                ruined by harsh wet soaking or hasty repairs. Amardeep trains its technicians in
                fabric chemistry and upholstery carpentry first—and lets you sit, inspect, and
                verify every cushion before paying your specialist directly.
              </p>

              <button
                type="button"
                onClick={onBookSlotClick}
                className="mt-8 rounded-sm bg-[#1C1A17] px-5 py-3 text-xs font-semibold tracking-wide text-[#F8F7F4] whitespace-nowrap shrink-0 transition-colors hover:bg-[#9A6B2F]"
              >
                Reserve Your Next Slot
              </button>
            </div>

            {/* Right Editorial Numbered Principles */}
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:col-span-7">
              {CRAFTSMANSHIP_PRINCIPLES.map((item) => (
                <div key={item.index} className="border-t border-[#E5E0D8] pt-5">
                  <span className="font-mono text-xs text-[#9A6B2F]">{item.index}</span>
                  <h3 className="mt-2 font-serif text-2xl font-medium text-[#1C1A17]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#5C564E]">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Adjacent Client Proof */}
          <div className="mt-16 border-t border-[#E5E0D8] pt-12">
            <p className="text-xs font-medium text-[#5C564E]">Verified Client Outcomes</p>
            <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
              {CLIENT_TESTIMONIALS.map((item) => (
                <blockquote
                  key={item.author}
                  className="flex flex-col justify-between border border-[#E5E0D8] bg-[#F8F7F4] p-7"
                >
                  <p className="text-[15px] leading-relaxed text-[#1C1A17]">“{item.quote}”</p>
                  <footer className="mt-6 flex flex-wrap items-end justify-between gap-3 border-t border-[#E5E0D8] pt-4">
                    <div>
                      <p className="text-sm font-semibold text-[#1C1A17]">{item.author}</p>
                      <p className="text-xs text-[#5C564E]">{item.role}</p>
                    </div>
                    <span className="font-mono text-xs text-[#9A6B2F] tabular-nums">
                      {item.metric}
                    </span>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Architectural Footer */}
      <footer className="bg-[#1C1A17] text-[#D6D0C6]">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-serif text-2xl font-medium text-[#F8F7F4]">
                Amardeep Cleaning &amp; Service
              </p>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#A8A095]">
                Specialist sofa deep cleaning, cushion &amp; pillow sanitization, high-density foam
                replacement, recliner repair, and upholstery restoration across Surat and Gujarat.
              </p>
            </div>

            <div className="md:col-span-3">
              <p className="text-xs font-semibold text-[#F8F7F4]">Navigation</p>
              <ul className="mt-3 space-y-2 text-xs text-[#A8A095]">
                <li>
                  <a href="#services" className="transition-colors hover:text-[#F8F7F4]">
                    Service Catalog
                  </a>
                </li>
                <li>
                  <a href="#book" className="transition-colors hover:text-[#F8F7F4]">
                    Book a Slot
                  </a>
                </li>
                <li>
                  <a href="#bookings" className="transition-colors hover:text-[#F8F7F4]">
                    My Bookings &amp; Pay Pro
                  </a>
                </li>
                <li>
                  <a href="#standards" className="transition-colors hover:text-[#F8F7F4]">
                    Upholstery &amp; Repair Standards
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <p className="text-xs font-semibold text-[#F8F7F4]">Service Dispatch Desk</p>
              <p className="mt-3 text-xs leading-relaxed text-[#A8A095]">
                Plot 14, Ground Floor, Canal Road, Vesu, Surat — 395007, Gujarat
              </p>
              <p className="mt-2 font-mono text-xs text-[#C69C63] tabular-nums">
                +91 98250 41720 · care@amardeepcleaning.in
              </p>
              <p className="mt-1 text-xs text-[#A8A095]">Daily Slots: 08:00 AM – 06:00 PM</p>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#2E2A25] pt-6 text-xs text-[#8C8479]">
            <p>© {new Date().getFullYear()} Amardeep Cleaning &amp; Service. All rights reserved.</p>
            <p>Zero-Advance Slot Reservations · Direct Specialist Settlement</p>
          </div>
        </div>
      </footer>
    </>
  );
}
