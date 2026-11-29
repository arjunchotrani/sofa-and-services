import {
  CleaningSpecialist,
  PropertyTier,
  ServiceAddOn,
  ServiceCategory,
  ServiceItem,
  TimeSlotOption,
} from '../types/booking';

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'All',
  'Sofa Cleaning',
  'Cushion Cleaning',
  'Sofa Repairs',
  'Leather & Recliner',
  'Carpets & Chairs',
];

export const SERVICES_CATALOG: ServiceItem[] = [
  {
    id: 'sofa-deep-shampoo',
    code: 'ACS-01',
    name: 'Sofa Deep Shampoo & Extraction',
    category: 'Sofa Cleaning',
    tagline: 'Low-moisture foam shampooing and hot-water extraction for fabric sofas.',
    description:
      'Removes tea, coffee, oil marks, body soils, and deep-seated dust from linen, bouclé, velvet, chenille, and suede sectional sofas without shrinking or color bleed.',
    basePrice: 799,
    durationLabel: '75–90 mins',
    crewSize: '2 Specialists',
    imageAlt: 'Freshly deep-cleaned cream woven linen three-seater designer sofa',
    surfaceNotes: 'Safe for delicate bouclé, Belgian linen, velvet, and suede; dries in 2–3 hours.',
    includedSteps: [
      'Industrial HEPA dry vacuuming across seat seams, armrests, and under-frames',
      'Targeted botanical enzyme pre-treatment for food, coffee, and ink stains',
      'Soft rotary brush agitation with pH-neutral fabric foam shampoo',
      'Dual-motor wet injection extraction to pull out dirt and moisture',
      'Fabric softening mist, odor neutralization, and brushed nap grooming',
    ],
  },
  {
    id: 'cushion-pillow-cleaning',
    code: 'ACS-02',
    name: 'Cushion, Bolster & Pillow Care',
    category: 'Cushion Cleaning',
    tagline: 'Deep sanitization and stain removal for seat pads, bolsters, and throw pillows.',
    description:
      'Restores freshness and loft to removable sofa seat cushions, back cushions, velvet accent pillows, bolsters, and tufted lounge pads using steam and gentle extraction.',
    basePrice: 499,
    durationLabel: '45–60 mins',
    crewSize: '1–2 Specialists',
    imageAlt: 'Freshly steamed linen seat cushions, velvet throw pillows, and bolsters on stone bench',
    surfaceNotes: 'Preserves delicate piping, concealed zippers, feather-down fills, and velvet pile.',
    includedSteps: [
      'Dust-mite and allergen extraction on both front and reverse cushion panels',
      'Collar, piping, and seam spot treatment with color-safe fabric cleanser',
      'Low-moisture steam sanitization to eliminate trapped odors and bacteria',
      'Internal foam or polyfill deodorizing and fluff restoration',
      'Gentle microfiber buffing and even drying alignment',
    ],
  },
  {
    id: 'sofa-frame-spring-repair',
    code: 'ACS-03',
    name: 'Sofa Frame, Spring & Sagging Repair',
    category: 'Sofa Repairs',
    tagline: 'On-site carpentry reinforcement, zig-zag spring replacement, and webbing fix.',
    description:
      'Fixes creaking wooden frames, broken armrests, loose legs, snapped elastic webbing, and sunken seat bases right inside your living room with seasoned hardwood and steel springs.',
    basePrice: 1299,
    durationLabel: '2–3 hrs',
    crewSize: '2 Craftsmen',
    imageAlt: 'High-density foam core, solid teak sofa joinery, brass tools, and upholstery swatches',
    surfaceNotes: 'Zero mess on-site drop-cloth setup; includes 1-year structural workmanship warranty.',
    includedSteps: [
      'Full underside inspection of timber joints, corner blocks, and suspension',
      'Replacement of fatigued zig-zag springs and heavy-duty elastic webbing belts',
      'Hardwood cleat reinforcement and precision glue-and-dowel frame tightening',
      'Leveling and tightening of wooden or brass sofa legs with felt floor pads',
      'Dust-cover non-woven base fabric re-stapling and load test sign-off',
    ],
  },
  {
    id: 'sofa-foam-reupholstery',
    code: 'ACS-04',
    name: 'Foam Replacement & Re-Upholstery',
    category: 'Sofa Repairs',
    tagline: '40-density HR foam core upgrade and tailored fabric or velvet re-covering.',
    description:
      'Brings flat, uncomfortable cushions back to showroom support with certified 40-density HR or memory foam toppers, complete fabric change, and tailored piping.',
    basePrice: 2499,
    durationLabel: 'On-Site / 48 hrs',
    crewSize: '2 Craftsmen',
    imageAlt: 'Tailored cream upholstered designer sofa freshly restored with crisp cushion loft',
    surfaceNotes: 'Bring 60+ curated linen, bouclé, suede, and velvet swatch books to your slot.',
    includedSteps: [
      'Seat bounce evaluation and precision measurement of cushion dimensions',
      'Custom-cut 40-density high-resilience foam or memory-foam layer refilling',
      'Recron fiber wrapping for plush rounded edges and smooth cover fit',
      'Stitching repair, concealed zipper replacement, or full fabric re-upholstery',
      'Final seam alignment and comfort inspection prior to specialist payment',
    ],
  },
  {
    id: 'leather-recliner-care',
    code: 'ACS-05',
    name: 'Leather Polish & Recliner Repair',
    category: 'Leather & Recliner',
    tagline: 'Deep leather nourishment, scuff touch-up, and recliner cable or motor repair.',
    description:
      'Cleans pores and replenishes natural oils on full-grain Italian leather and leatherette sofas while repairing jammed recliner handles, release cables, and motorized actuators.',
    basePrice: 1499,
    durationLabel: '90–120 mins',
    crewSize: '2 Specialists',
    imageAlt: 'Conditioned cognac leather sofa and matching leather recliner armchair in sunlit lounge',
    surfaceNotes: 'Zero silicone glare; leaves a supple matte finish that prevents leather cracking.',
    includedSteps: [
      'pH-balanced leather foam cleansing to lift skin oils and grime from grain',
      'Beeswax & lanolin conditioning balm application to restore suppleness',
      'Minor color scuff blending on armrests and headrest panels',
      'Recliner release lever, steel tension cable, and footrest scissor-track tune-up',
      'Motorized recliner power adapter and switch diagnostics (if applicable)',
    ],
  },
  {
    id: 'carpet-chair-curtain-steam',
    code: 'ACS-06',
    name: 'Rug, Dining Chair & Drapery Steam',
    category: 'Carpets & Chairs',
    tagline: 'Hot-water extraction for hand-tufted rugs, dining chairs, and sheer drapes.',
    description:
      'Completes your living room refresh with deep shampooing for wool and viscose area rugs, upholstered dining chair sets, ottomans, and hanging curtain steam press.',
    basePrice: 899,
    durationLabel: '60–90 mins',
    crewSize: '2 Specialists',
    imageAlt: 'Freshly steam-cleaned wool rug, upholstered dining chairs, and sheer linen curtains',
    surfaceNotes: 'On-site hanging curtain steaming requires no un-hooking or rod removal.',
    includedSteps: [
      'High-suction beater vacuuming of rug pile and dining chair seat crevices',
      'Fiber-safe stain spot lifting for wine, curry, and foot-traffic lanes',
      'Low-moisture foam extraction for dining chairs, poufs, and area rugs',
      'Vertical dry-steam sanitization and crease release for hanging drapes',
      'Fringe brushing and anti-odor finish across all soft furnishings',
    ],
  },
];

export const PROPERTY_TIERS: PropertyTier[] = [
  { id: '3-seater', label: '3-Seater Sofa', areaHint: 'Up to 3 seats / 6 cushions', multiplier: 1.0 },
  { id: '5-seater', label: '5-Seater (3+2)', areaHint: 'Standard living room set', multiplier: 1.4 },
  { id: 'l-shape', label: 'L-Shape / 6–7 Seat', areaHint: 'Sectional + chaise lounger', multiplier: 1.75 },
  { id: 'full-lounge', label: '8+ Seat Lounge', areaHint: 'Large sectional + recliners', multiplier: 2.15 },
];

export const SERVICE_ADDONS: ServiceAddOn[] = [
  {
    id: 'extra-cushions-wash',
    name: 'Extra Cushion Deep Wash (Up to 6)',
    description: 'Stain treatment & steam sanitization for additional throw pillows or bolsters.',
    price: 349,
  },
  {
    id: 'fabric-stain-guard',
    name: 'Anti-Stain Fabric Guard Shield',
    description: 'Invisible hydrophobic protective mist that repels tea, coffee, and spills.',
    price: 499,
  },
  {
    id: 'zipper-stitch-fix',
    name: 'Zipper & Seam Stitching Repair',
    description: 'On-site replacement of broken cushion zippers and split piping seams.',
    price: 299,
  },
  {
    id: 'dust-mite-steam',
    name: 'Anti-Dust Mite High-Temp Steam',
    description: '140°C dry-vapor allergen pass ideal for kids, pets, and sensitive skin.',
    price: 399,
  },
];

// TODO(client): confirm real names, roles, employee codes and experience.
// Unverified ratings, job counts and personal UPI IDs were removed.
export const CLEANING_SPECIALISTS: CleaningSpecialist[] = [
  {
    id: 'pro-rajesh',
    name: 'Rajesh Verma',
    role: 'Senior Sofa Extraction Lead',
    employeeCode: 'ACS-PRO-104',
    experienceYears: 8,
    specialty: 'Fabric, Linen & Velvet Sofas',
    initials: 'RV',
    serviceIds: ['sofa-deep-shampoo', 'carpet-chair-curtain-steam'],
  },
  {
    id: 'pro-vikram',
    name: 'Vikram Solanki',
    role: 'Master Sofa Repair & Frame Lead',
    employeeCode: 'ACS-PRO-118',
    experienceYears: 9,
    specialty: 'Frames, Springs & Sagging Fix',
    initials: 'VS',
    serviceIds: ['sofa-frame-spring-repair', 'sofa-foam-reupholstery'],
  },
  {
    id: 'pro-amit',
    name: 'Amit Patel',
    role: 'Cushion & Foam Restoration Lead',
    employeeCode: 'ACS-PRO-127',
    experienceYears: 7,
    specialty: 'Cushion Cleaning & HR Foam',
    initials: 'AP',
    serviceIds: ['cushion-pillow-cleaning', 'sofa-foam-reupholstery', 'sofa-deep-shampoo'],
  },
  {
    id: 'pro-suresh',
    name: 'Suresh Jadeja',
    role: 'Leather & Recliner Technician',
    employeeCode: 'ACS-PRO-141',
    experienceYears: 6,
    specialty: 'Italian Leather & Recliners',
    initials: 'SJ',
    serviceIds: ['leather-recliner-care'],
  },
];

export const TIME_SLOTS: TimeSlotOption[] = [
  { id: 'slot-0800', timeLabel: '08:00 AM', windowLabel: '08:00 – 08:45 AM Arrival', startMinutes: 8 * 60, baseCapacity: 3 },
  { id: 'slot-1030', timeLabel: '10:30 AM', windowLabel: '10:30 – 11:15 AM Arrival', startMinutes: 10 * 60 + 30, baseCapacity: 3 },
  { id: 'slot-1330', timeLabel: '01:30 PM', windowLabel: '01:30 – 02:15 PM Arrival', startMinutes: 13 * 60 + 30, baseCapacity: 2 },
  { id: 'slot-1600', timeLabel: '04:00 PM', windowLabel: '04:00 – 04:45 PM Arrival', startMinutes: 16 * 60, baseCapacity: 2 },
  { id: 'slot-1800', timeLabel: '06:00 PM', windowLabel: '06:00 – 06:45 PM Arrival', startMinutes: 18 * 60, baseCapacity: 2 },
];

// TODO(client): confirm the warranty / guarantee promises in item 04 are real policy.
export const CRAFTSMANSHIP_PRINCIPLES = [
  {
    index: '01.',
    title: 'Fabric-Tested Low-Moisture Chemistry',
    detail:
      'Every sofa and cushion is weave-checked first—using neutral dry-foam for bouclé, velvet, and suede so fabrics dry in 2–3 hours with zero shrinkage or watermark rings.',
  },
  {
    index: '02.',
    title: 'Inspect First, Pay After the Job',
    detail:
      'Lock your cleaning or repair slot with ₹0 advance. Test the seat bounce, inspect every cushion seam, and only then pay — cash to your specialist or UPI to Amardeep.',
  },
  {
    index: '03.',
    title: 'Master Upholstery Carpenters On-Site',
    detail:
      'From snapped zig-zag springs and creaking teak frames to 40-density HR foam swaps and recliner cables, our in-house craftsmen bring tools and fabric swatches to your home.',
  },
  {
    index: '04.',
    title: '1-Year Repair & 48-Hour Stain Guarantee',
    detail:
      'Every frame, spring, and foam repair carries a 12-month workmanship warranty, and any stubborn sofa spot gets a free re-treatment slot within 48 hours.',
  },
];

// TODO(client): SAMPLE testimonials. Hidden unless VITE_SHOW_TESTIMONIALS=true.
// Replace with real, consented customer reviews before enabling.
export const CLIENT_TESTIMONIALS = [
  {
    quote:
      'Our 7-seater oatmeal bouclé sectional had coffee rings on three cushions and a sagging corner spring. Vikram repaired the webbing and swapped the seat foam in two hours, while Rajesh extracted every cushion spotless—and paying them directly on UPI right after testing the seat felt completely transparent.',
    author: 'Neha Desai',
    role: 'Homeowner & Interior Stylist, Vesu · Surat',
    metric: '7-Seater Clean + Foam & Spring Repair',
  },
  {
    quote:
      'My cognac leather recliner had a jammed footrest cable and dried-out armrests. Suresh replaced the steel release cable, conditioned the entire 3+2 leather set, and left zero oily residue. Booking a Sunday 10:30 AM slot with ₹0 advance was effortless.',
    author: 'Pranav Mehta',
    role: 'Homeowner, Piplod · 5-Seater Leather & Recliner',
    metric: 'Completed in 1 hr 50 mins',
  },
];

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
