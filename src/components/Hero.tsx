import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { HERO_IMAGE } from '../data/images';
import { cta, EASE_OUT, fadeUp, motion, Stagger } from './motion';

interface HeroProps {
  onReserveClick: () => void;
}

const PROOF_METRICS = [
  { value: '5', label: 'Daily Arrival Windows, 8 AM – 6 PM' },
  { value: '2–3 Hrs', label: 'Fast Dry-Foam Extraction' },
  { value: '₹0', label: 'Advance Required to Book Slot' },
  { value: 'Pay After', label: 'Cash or UPI Once You Are Happy' },
];

export function Hero({ onReserveClick }: HeroProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <section id="top" className="border-b border-[#E5E0D8] bg-[#F8F7F4]">
      <div className="mx-auto max-w-7xl px-5 pt-10 pb-12 sm:px-8 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
          {/* Left editorial column — staggers in on load */}
          <Stagger immediate stagger={0.1} delay={0.15} className="flex flex-col justify-between py-2 lg:col-span-5">
            <div>
              <motion.p variants={fadeUp} className="text-xs font-medium tracking-wide text-[#5C564E]">
                Sofa Cleaning, Cushion Care &amp; Upholstery Repairs <span aria-hidden="true">·</span> Surat &amp; Gujarat
              </motion.p>

              <motion.h1
                variants={fadeUp}
                className="mt-5 font-serif leading-[1.06] font-medium tracking-tight text-[#1C1A17]"
                style={{ fontSize: 'clamp(2.5rem, 4.2vw, 3.85rem)' }}
              >
                Sofa cleaning, cushion care, and bespoke sofa repairs.
              </motion.h1>

              <motion.p variants={fadeUp} className="mt-6 max-w-md text-[15px] leading-relaxed text-[#5C564E]">
                Deep foam shampooing for fabric and leather sofas, steam sanitization for cushions
                and bolsters, plus on-site spring, frame, recliner, and high-density foam repairs.
                Reserve an arrival slot with ₹0 advance and pay only after you test and inspect
                every seat.
              </motion.p>

              <motion.div variants={fadeUp} className="mt-8 flex flex-wrap items-center gap-5">
                <motion.button
                  type="button"
                  onClick={onReserveClick}
                  initial="rest"
                  animate="rest"
                  whileHover="hover"
                  whileTap={{ scale: 0.97 }}
                  variants={{
                    rest: { backgroundColor: '#9A6B2F', scale: 1 },
                    hover: { backgroundColor: '#7D5422', scale: 1.03 },
                  }}
                  transition={cta().transition}
                  className="inline-flex shrink-0 items-center gap-2.5 rounded-sm bg-[#9A6B2F] px-6 py-3.5 text-sm font-semibold whitespace-nowrap text-white"
                >
                  <span>Book a Sofa Care Slot</span>
                  <motion.span
                    className="inline-flex"
                    variants={{ rest: { x: 0 }, hover: { x: 4 } }}
                    transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </motion.span>
                </motion.button>

                <motion.a
                  href="#services"
                  {...cta({ color: '#1C1A17' }, { color: '#9A6B2F' }, { lift: true })}
                  className="shrink-0 text-sm font-medium whitespace-nowrap text-[#1C1A17] underline decoration-[#C69C63] underline-offset-4"
                >
                  Explore Sofa &amp; Repair Services
                </motion.a>
              </motion.div>
            </div>

            <motion.div variants={fadeUp} className="mt-10 border-t border-[#E5E0D8] pt-6">
              <p className="text-xs text-[#5C564E]">
                Sofa Shampoo <span aria-hidden="true">·</span> Cushion Sanitization{' '}
                <span aria-hidden="true">·</span> Foam &amp; Frame Repair{' '}
                <span aria-hidden="true">·</span> Leather &amp; Recliners
              </p>
            </motion.div>
          </Stagger>

          {/* Right media frame — image settles in on load */}
          <motion.div
            className="lg:col-span-7"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.1 }}
          >
            <div className="relative h-full min-h-[320px] overflow-hidden rounded-sm bg-[#1C1A17] lg:min-h-[480px]">
              {!heroImgFailed ? (
                <motion.img
                  src={HERO_IMAGE}
                  fetchPriority="high"
                  width={1376}
                  height={768}
                  alt="Restored oatmeal boucle L-shaped designer sofa with plush cushions in a sunlit architectural living room"
                  onError={() => setHeroImgFailed(true)}
                  initial={{ scale: 1.08 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 1.6, ease: EASE_OUT }}
                  className="h-full w-full object-cover lg:h-full"
                />
              ) : (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-gradient-to-br from-[#2B2722] to-[#1C1A17] p-8 text-center">
                  <span className="font-serif text-3xl text-[#F8F7F4]">Amardeep Sofa &amp; Upholstery Studio</span>
                  <span className="mt-2 text-xs text-[#C69C63]">Sofa Deep Cleaning · Cushion Care · Frame &amp; Foam Repairs</span>
                </div>
              )}

              <motion.div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-6 pt-16 pb-5"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.6 }}
              >
                <div className="flex flex-wrap items-end justify-between gap-2 text-[#F8F7F4]">
                  <div>
                    <p className="font-serif text-xl font-medium">Upholstery Extraction &amp; On-Site Repair Studio</p>
                    <p className="text-xs text-[#E5E0D8]">
                      Bouclé, linen, velvet, Italian leather, HR foam cores &amp; recliner mechanisms
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#C69C63] tabular-nums">08:00 AM – 06:00 PM Daily</span>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Proof strip — staggered reveal on scroll */}
        <Stagger className="mt-10 grid grid-cols-2 border-t border-b border-[#E5E0D8] sm:grid-cols-4" stagger={0.1}>
          {PROOF_METRICS.map((metric, idx) => (
            <motion.div
              key={metric.label}
              variants={fadeUp}
              className={`py-5 pr-4 ${idx > 0 ? 'sm:border-l sm:border-[#E5E0D8] sm:pl-6' : ''} ${
                idx === 1 || idx === 3 ? 'border-l border-[#E5E0D8] pl-5 sm:pl-6' : ''
              } ${idx >= 2 ? 'border-t border-[#E5E0D8] sm:border-t-0' : ''}`}
            >
              <p className="font-serif text-2xl font-semibold text-[#1C1A17] tabular-nums sm:text-3xl">{metric.value}</p>
              <p className="mt-1 text-xs text-[#5C564E]">{metric.label}</p>
            </motion.div>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
