import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { HERO_IMAGE_PATH } from '../data/catalog';

interface HeroProps {
  onReserveClick: () => void;
}

const PROOF_METRICS = [
  { value: '6,200+', label: 'Sofas & Cushions Restored' },
  { value: '2–3 Hrs', label: 'Fast Dry-Foam Extraction' },
  { value: '₹0', label: 'Advance Required to Book Slot' },
  { value: 'Direct Pay', label: 'Settle Cash or UPI With Your Pro' },
];

export function Hero({ onReserveClick }: HeroProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <section id="top" className="border-b border-[#E5E0D8] bg-[#F8F7F4]">
      <div className="mx-auto max-w-7xl px-5 pt-10 pb-12 sm:px-8 lg:pt-14 lg:pb-16">
        {/* Balanced 2-column architectural split */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
          {/* Left Editorial Column */}
          <div className="flex flex-col justify-between py-2 lg:col-span-5">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#5C564E]">
                Sofa Cleaning, Cushion Care &amp; Upholstery Repairs <span aria-hidden="true">·</span> Surat &amp; Gujarat
              </p>

              <h1
                className="mt-5 font-serif font-medium tracking-tight text-[#1C1A17] leading-[1.06]"
                style={{ fontSize: 'clamp(2.5rem, 4.2vw, 3.85rem)' }}
              >
                Sofa cleaning, cushion care, and bespoke sofa repairs.
              </h1>

              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-[#5C564E]">
                Deep foam shampooing for fabric and leather sofas, steam sanitization for cushions
                and bolsters, plus on-site spring, frame, recliner, and high-density foam repairs.
                Reserve an arrival slot with ₹0 advance and pay your assigned technician directly
                once you test and inspect every seat.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={onReserveClick}
                  className="inline-flex items-center gap-2.5 rounded-sm bg-[#9A6B2F] px-6 py-3.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#7D5422]"
                >
                  <span>Book a Sofa Care Slot</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <a
                  href="#services"
                  className="text-sm font-medium text-[#1C1A17] underline decoration-[#C69C63] underline-offset-4 whitespace-nowrap shrink-0 transition-colors hover:text-[#9A6B2F]"
                >
                  Explore Sofa &amp; Repair Services
                </a>
              </div>
            </div>

            <div className="mt-10 border-t border-[#E5E0D8] pt-6">
              <p className="text-xs text-[#5C564E]">
                Sofa Shampoo <span aria-hidden="true">·</span> Cushion Sanitization{' '}
                <span aria-hidden="true">·</span> Foam &amp; Frame Repair{' '}
                <span aria-hidden="true">·</span> Leather &amp; Recliners
              </p>
            </div>
          </div>

          {/* Right Full-Height Architectural Media Frame */}
          <div className="lg:col-span-7">
            <div className="relative h-full min-h-[320px] overflow-hidden rounded-sm bg-[#1C1A17] lg:min-h-[480px]">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Restored oatmeal boucle L-shaped designer sofa with plush cushions in a sunlit architectural living room"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover lg:h-full"
                />
              ) : (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-gradient-to-br from-[#2B2722] to-[#1C1A17] p-8 text-center">
                  <span className="font-serif text-3xl text-[#F8F7F4]">
                    Amardeep Sofa &amp; Upholstery Studio
                  </span>
                  <span className="mt-2 text-xs text-[#C69C63]">
                    Sofa Deep Cleaning · Cushion Care · Frame &amp; Foam Repairs
                  </span>
                </div>
              )}

              {/* Measured bottom contrast scrim */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-6 pt-16 pb-5">
                <div className="flex flex-wrap items-end justify-between gap-2 text-[#F8F7F4]">
                  <div>
                    <p className="font-serif text-xl font-medium">
                      Upholstery Extraction &amp; On-Site Repair Studio
                    </p>
                    <p className="text-xs text-[#E5E0D8]">
                      Bouclé, linen, velvet, Italian leather, HR foam cores &amp; recliner mechanisms
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#C69C63] tabular-nums">
                    08:00 AM – 06:00 PM Daily
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column proof strip below hero split */}
        <div className="mt-10 grid grid-cols-2 border-t border-b border-[#E5E0D8] sm:grid-cols-4">
          {PROOF_METRICS.map((metric, idx) => (
            <div
              key={metric.label}
              className={`py-5 pr-4 ${
                idx > 0 ? 'sm:border-l sm:border-[#E5E0D8] sm:pl-6' : ''
              } ${idx === 1 || idx === 3 ? 'border-l border-[#E5E0D8] pl-5 sm:pl-6' : ''} ${
                idx >= 2 ? 'border-t border-[#E5E0D8] sm:border-t-0' : ''
              }`}
            >
              <p className="font-serif text-2xl font-semibold text-[#1C1A17] tabular-nums sm:text-3xl">
                {metric.value}
              </p>
              <p className="mt-1 text-xs text-[#5C564E]">{metric.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
