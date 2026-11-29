import { Check, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { formatINR, SERVICE_CATEGORIES, SERVICES_CATALOG } from '../data/catalog';
import { SERVICE_IMAGES } from '../data/images';
import type { ServiceCategory, ServiceItem } from '../types/booking';
import { Modal } from './Modal';
import { AnimatePresence, cta, EASE_OUT, fadeUp, inView, motion, Reveal, SegmentedTabs, tap } from './motion';

/** Card reveal: staggered by column, lifts on hover, fades out when filtered away. */
const cardVariants = {
  hidden: { opacity: 0, y: 28 },
  show: (i: number) => ({ opacity: 1, y: 0, boxShadow: '0 0px 0px 0px rgba(28,26,23,0)', transition: { duration: 0.6, ease: EASE_OUT, delay: (i % 3) * 0.1 } }),
  hover: { y: -6, boxShadow: '0 18px 40px -24px rgba(28,26,23,0.45)', transition: { type: 'spring' as const, stiffness: 320, damping: 24 } },
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.2 } },
};

interface ServiceCatalogProps {
  selectedServiceIds: string[];
  onSelectServiceForBooking: (serviceId: string) => void;
  onToggleServiceInBooking: (serviceId: string) => void;
}

function ArchitecturalBlueprintVisual({ code, name }: { code: string; name: string }) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-[#1C1A17] p-6 text-[#F8F7F4]">
      <svg
        aria-hidden="true"
        viewBox="0 0 360 220"
        className="absolute inset-0 h-full w-full opacity-35"
        fill="none"
      >
        <path d="M24 28H336V192H24V28Z" stroke="#C69C63" strokeWidth="0.9" />
        <path d="M24 94H188V192" stroke="#C69C63" strokeWidth="0.75" />
        <path d="M188 28V142H336" stroke="#C69C63" strokeWidth="0.75" />
        <path d="M98 28V94" stroke="#C69C63" strokeWidth="0.6" strokeDasharray="3 3" />
        <path d="M248 142V192" stroke="#C69C63" strokeWidth="0.6" strokeDasharray="3 3" />
        <circle cx="188" cy="118" r="24" stroke="#C69C63" strokeWidth="0.8" />
        <line x1="24" y1="168" x2="336" y2="168" stroke="#C69C63" strokeWidth="0.4" />
        <line x1="264" y1="28" x2="264" y2="142" stroke="#C69C63" strokeWidth="0.5" />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-xs font-mono text-[#C69C63]">
        <span>{code}</span>
        <span>SOFA CARE</span>
      </div>

      <div className="relative z-10">
        <p className="font-serif text-2xl font-medium text-[#F8F7F4]">{name}</p>
        <p className="mt-1 text-xs text-[#D6D0C6]">
          On-site sofa, cushion &amp; upholstery care
        </p>
      </div>
    </div>
  );
}

export function ServiceCatalog({
  selectedServiceIds,
  onSelectServiceForBooking,
  onToggleServiceInBooking,
}: ServiceCatalogProps) {
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [detailService, setDetailService] = useState<ServiceItem | null>(null);

  const visibleServices =
    activeCategory === 'All'
      ? SERVICES_CATALOG
      : SERVICES_CATALOG.filter((item) => item.category === activeCategory);

  return (
    <section id="services" className="border-b border-[#E5E0D8] bg-[#F8F7F4] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Section Header + Filter Tabs */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="max-w-xl">
            <p className="text-xs font-medium text-[#9A6B2F]">Sofa, Cushion &amp; Repair Collections</p>
            <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#1C1A17] sm:text-4xl">
              Dedicated care for sofas, cushions, foam, and frames.
            </h2>
          </Reveal>

          <Reveal delay={0.1}>
            <SegmentedTabs
              items={SERVICE_CATEGORIES.map((c) => ({ id: c, label: c }))}
              value={activeCategory}
              onChange={setActiveCategory}
              layoutId="catalog-filter"
              ariaLabel="Filter cleaning services"
              className="flex-wrap"
            />
          </Reveal>
        </div>

        {/* Uniform 3-column architectural catalog grid */}
        <motion.div layout className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
          {visibleServices.map((service, index) => {
            const isSelected = selectedServiceIds.includes(service.id);
            const imageSrc = SERVICE_IMAGES[service.id];
            const showImage = Boolean(imageSrc && !failedImages[service.id]);

            return (
              <motion.article
                key={service.id}
                layout
                custom={index}
                variants={cardVariants}
                initial="hidden"
                whileInView="show"
                viewport={inView}
                whileHover="hover"
                exit="exit"
                className="flex flex-col justify-between border border-[#E5E0D8] bg-[#FFFFFF]"
              >
                <div>
                  {/* 4:3 Uniform Media Slot */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFECE6]">
                    {showImage ? (
                      <motion.img
                        src={imageSrc}
                        variants={{ show: { scale: 1 }, hover: { scale: 1.05 } }}
                        transition={{ duration: 0.6, ease: EASE_OUT }}
                        loading="lazy"
                        decoding="async"
                        width={900}
                        height={672}
                        alt={service.imageAlt}
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [service.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ArchitecturalBlueprintVisual code={service.code} name={service.name} />
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-6">
                    <div className="flex items-center gap-2 text-xs text-[#5C564E]">
                      <span className="font-mono">{service.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{service.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{service.durationLabel}</span>
                    </div>

                    <h3 className="mt-2.5 font-serif text-2xl font-medium text-[#1C1A17]">
                      {service.name}
                    </h3>

                    <p className="mt-2.5 text-sm leading-relaxed text-[#5C564E]">
                      {service.description}
                    </p>
                  </div>
                </div>

                {/* Card Footer with aligned price baseline */}
                <div className="border-t border-[#E5E0D8] px-6 py-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <div>
                      <span className="block text-[11px] text-[#5C564E]">Starting tariff</span>
                      <span className="font-mono text-base font-medium text-[#1C1A17] tabular-nums">
                        {formatINR(service.basePrice)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <motion.button
                        type="button"
                        onClick={() => setDetailService(service)}
                        {...tap({ color: '#1C1A17' })}
                        className="shrink-0 text-xs font-medium whitespace-nowrap text-[#5C564E] underline underline-offset-4"
                      >
                        View Scope
                      </motion.button>

                      <motion.button
                        type="button"
                        onClick={() => onSelectServiceForBooking(service.id)}
                        {...cta(
                          isSelected
                            ? { backgroundColor: '#9A6B2F', color: '#FFFFFF' }
                            : { backgroundColor: '#1C1A17', color: '#F8F7F4' },
                          { backgroundColor: isSelected ? '#7D5422' : '#9A6B2F' }
                        )}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
                      >
                        {isSelected ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>In Slot</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Book Slot</span>
                          </>
                        )}
                      </motion.button>
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Service Scope Detail Modal */}
      <AnimatePresence>
      {detailService && (
        <Modal key="scope" onClose={() => setDetailService(null)} labelledBy="scope-modal-title" className="max-w-xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D8] pb-5">
              <div>
                <p className="text-xs text-[#5C564E]">
                  <span className="font-mono">{detailService.code}</span>{' '}
                  <span aria-hidden="true">·</span> {detailService.category}{' '}
                  <span aria-hidden="true">·</span> {detailService.crewSize}
                </p>
                <h3
                  id="scope-modal-title"
                  className="mt-1.5 font-serif text-3xl font-medium text-[#1C1A17]"
                >
                  {detailService.name}
                </h3>
              </div>

              <motion.button
                type="button"
                onClick={() => setDetailService(null)}
                aria-label="Close service scope details"
                {...tap({ color: '#1C1A17', borderColor: '#1C1A17' })}
                className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-[#E5E0D8] text-[#5C564E]"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#5C564E]">
              {detailService.description}
            </p>

            <div className="mt-6 bg-[#F8F7F4] p-4 border border-[#E5E0D8]">
              <p className="text-xs font-semibold text-[#1C1A17]">Fabric &amp; Craftsmanship Note</p>
              <p className="mt-1 text-xs leading-relaxed text-[#5C564E]">
                {detailService.surfaceNotes}
              </p>
            </div>

            <div className="mt-6">
              <p className="text-xs font-semibold text-[#1C1A17]">Included Treatment &amp; Repair Checklist</p>
              <motion.ol
                className="mt-3 space-y-2.5 text-sm text-[#5C564E]"
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } } }}
              >
                {detailService.includedSteps.map((step, i) => (
                  <motion.li key={step} variants={fadeUp} className="flex items-start gap-3">
                    <span className="font-mono text-xs text-[#9A6B2F] pt-0.5 tabular-nums">
                      0{i + 1}.
                    </span>
                    <span>{step}</span>
                  </motion.li>
                ))}
              </motion.ol>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E0D8] pt-5">
              <div>
                <span className="block text-xs text-[#5C564E]">
                  Base tariff ({detailService.durationLabel})
                </span>
                <span className="font-mono text-xl font-medium text-[#1C1A17] tabular-nums">
                  {formatINR(detailService.basePrice)}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <motion.button
                  type="button"
                  onClick={() => {
                    onToggleServiceInBooking(detailService.id);
                  }}
                  {...cta({ borderColor: '#E5E0D8' }, { borderColor: '#1C1A17' })}
                  className="shrink-0 rounded-sm border border-[#E5E0D8] px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-[#1C1A17]"
                >
                  {selectedServiceIds.includes(detailService.id)
                    ? 'Remove from Slot'
                    : 'Add to Slot'}
                </motion.button>
                <motion.button
                  type="button"
                  onClick={() => {
                    onSelectServiceForBooking(detailService.id);
                    setDetailService(null);
                  }}
                  {...cta({ backgroundColor: '#9A6B2F' }, { backgroundColor: '#7D5422' })}
                  className="shrink-0 rounded-sm bg-[#9A6B2F] px-5 py-2.5 text-xs font-semibold whitespace-nowrap text-white"
                >
                  Proceed to Slot Booking
                </motion.button>
              </div>
            </div>
        </Modal>
      )}
      </AnimatePresence>
    </section>
  );
}
