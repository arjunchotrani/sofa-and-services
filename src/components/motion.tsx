/**
 * Shared Framer Motion (`motion` package) building blocks so every section
 * animates with the same timing and feel.
 */
import { type HTMLMotionProps, motion, MotionConfig, type Transition, type Variants } from 'motion/react';
import type { ReactNode } from 'react';

export { AnimatePresence, motion } from 'motion/react';

/** Soft "expo out" ease used for reveals. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const spring: Transition = { type: 'spring', stiffness: 420, damping: 30, mass: 0.6 };
export const softSpring: Transition = { type: 'spring', stiffness: 260, damping: 26 };

/** Fade + rise. Used by Reveal, Stagger children and list items. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT } },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.6, ease: EASE_OUT } },
};

/** Viewport settings for scroll-triggered animations (play once, ~20% visible). */
export const inView = { once: true, amount: 0.2 } as const;

/** Springy transforms, but colours cross-fade on a short tween. */
const COLOR_TWEEN = { duration: 0.2, ease: 'easeOut' } as const;
export const interactive: Transition = {
  ...spring,
  backgroundColor: COLOR_TWEEN,
  color: COLOR_TWEEN,
  borderColor: COLOR_TWEEN,
  opacity: COLOR_TWEEN,
};

/** Hover/press feel for primary buttons and links styled as buttons. */
export const pressable = {
  whileHover: { scale: 1.03 },
  whileTap: { scale: 0.97 },
  transition: interactive,
} as const;

type Style = Record<string, string | number>;

/**
 * Props for a button whose colours animate on hover.
 * `rest` is its normal look (may depend on state), `hover` what changes on hover.
 * Uses object targets so hover always returns to the *current* rest look.
 */
export function cta(rest: Style = {}, hover: Style = {}, opts: { disabled?: boolean; lift?: boolean } = {}) {
  const { disabled = false, lift = false } = opts;
  return {
    initial: false as const,
    animate: { scale: 1, y: 0, ...rest },
    whileHover: disabled ? undefined : { ...(lift ? { y: -1 } : { scale: 1.03 }), ...hover },
    whileTap: disabled ? undefined : { scale: 0.97 },
    transition: interactive,
  };
}

/** Subtle press (and optional hover colour) for small text / icon buttons. */
export const tap = (hover: Style = {}) => ({
  whileHover: Object.keys(hover).length ? hover : undefined,
  whileTap: { scale: 0.94 },
  transition: interactive,
});

/* ------------------------------ Tiles ------------------------------- */

type TileTone = 'brass' | 'dark' | 'solid';
const TILE_DISABLED: Style = { borderColor: '#E5E0D8', backgroundColor: '#F1EFEA', color: '#9A948A' };
const TILE_STYLES: Record<TileTone, { idle: Style; selected: Style; hover: Style }> = {
  // light tile, brass outline when selected (services, add-ons, specialists)
  brass: {
    idle: { borderColor: '#E5E0D8', backgroundColor: '#FFFFFF', color: '#1C1A17' },
    selected: { borderColor: '#9A6B2F', backgroundColor: '#F8F7F4', color: '#1C1A17' },
    hover: { borderColor: '#A5A3A2' },
  },
  // fills espresso when selected (sofa size, time slots, tips)
  dark: {
    idle: { borderColor: '#E5E0D8', backgroundColor: '#FFFFFF', color: '#1C1A17' },
    selected: { borderColor: '#1C1A17', backgroundColor: '#1C1A17', color: '#F8F7F4' },
    hover: { borderColor: '#9A6B2F' },
  },
  // fills brass when selected (dates)
  solid: {
    idle: { borderColor: '#E5E0D8', backgroundColor: '#FFFFFF', color: '#1C1A17' },
    selected: { borderColor: '#9A6B2F', backgroundColor: '#9A6B2F', color: '#FFFFFF' },
    hover: { borderColor: '#1C1A17' },
  },
};

type TileProps = Omit<HTMLMotionProps<'button'>, 'animate' | 'whileHover' | 'whileTap' | 'children'> & {
  selected?: boolean;
  disabled?: boolean;
  tone?: TileTone;
  /** Override the idle look (e.g. a greyed "fully booked" day that is still clickable). */
  idleStyle?: Style;
  children: ReactNode;
};

/** Selectable option tile with animated selection, hover lift and press. */
export function Tile({
  selected = false,
  disabled = false,
  tone = 'brass',
  idleStyle,
  className = '',
  children,
  ...rest
}: TileProps) {
  const s = TILE_STYLES[tone];
  const look = disabled ? TILE_DISABLED : selected ? s.selected : { ...s.idle, ...idleStyle };
  return (
    <motion.button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      initial={false}
      animate={{ y: 0, scale: 1, ...look }}
      whileHover={disabled || selected ? undefined : { y: -2, ...s.hover }}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      transition={interactive}
      className={`border ${disabled ? 'cursor-not-allowed' : ''} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

/* --------------------------- Segmented tabs ------------------------- */

interface SegmentedTabsProps<T extends string> {
  items: ReadonlyArray<{ id: T; label: ReactNode }>;
  value: T;
  onChange: (id: T) => void;
  /** Unique per tab bar on the page, so the highlight only slides within it. */
  layoutId: string;
  ariaLabel: string;
  role?: 'tablist' | 'group';
  className?: string;
  itemClassName?: string;
}

/** Tab bar whose white highlight slides between options. */
export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
  layoutId,
  ariaLabel,
  role = 'tablist',
  className = '',
  itemClassName = 'px-3.5 py-2',
}: SegmentedTabsProps<T>) {
  return (
    <div role={role} aria-label={ariaLabel} className={`flex items-center gap-1 rounded-sm bg-[#EFECE6] p-1 ${className}`}>
      {items.map((item) => {
        const active = item.id === value;
        return (
          <motion.button
            key={item.id}
            type="button"
            {...(role === 'tablist' ? { role: 'tab', 'aria-selected': active } : { 'aria-pressed': active })}
            onClick={() => onChange(item.id)}
            initial={false}
            animate={{ color: active ? '#1C1A17' : '#5C564E' }}
            whileHover={active ? undefined : { color: '#1C1A17' }}
            whileTap={{ scale: 0.96 }}
            transition={interactive}
            className={`relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-sm text-xs font-medium whitespace-nowrap ${itemClassName}`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                aria-hidden="true"
                className="absolute inset-0 rounded-sm bg-[#FFFFFF] shadow-xs"
                transition={softSpring}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">{item.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** Plays on mount instead of when scrolled into view (for above-the-fold content). */
  immediate?: boolean;
}

/** Fades and lifts its content in when scrolled into view. */
export function Reveal({ children, className, delay = 0, immediate = false }: RevealProps) {
  return (
    <motion.div
      className={className}
      variants={fadeUp}
      initial="hidden"
      {...(immediate ? { animate: 'show' } : { whileInView: 'show', viewport: inView })}
      transition={{ delay }}
    >
      {children}
    </motion.div>
  );
}

interface StaggerProps {
  children: ReactNode;
  className?: string;
  /** Seconds between each child. */
  stagger?: number;
  delay?: number;
  immediate?: boolean;
}

/**
 * Container that reveals its direct `motion.*` children (using `variants={fadeUp}`)
 * one after another when it scrolls into view.
 */
export function Stagger({ children, className, stagger = 0.08, delay = 0, immediate = false }: StaggerProps) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      {...(immediate ? { animate: 'show' } : { whileInView: 'show', viewport: inView })}
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

/** Rotating loading indicator (replaces CSS `animate-spin`). */
export function Spinner({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.span
      className={`inline-flex ${className ?? ''}`}
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, ease: 'linear', duration: 0.9 }}
      aria-hidden="true"
    >
      {children}
    </motion.span>
  );
}

/** Honour the visitor's "reduce motion" OS setting across the whole app. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
