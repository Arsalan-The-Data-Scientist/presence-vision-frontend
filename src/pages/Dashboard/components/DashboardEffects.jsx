import { useEffect, useRef, useState } from 'react';
import { motion, animate, useInView } from 'framer-motion';

export const dashStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export const dashItem = {
  hidden: { opacity: 0, y: 16, scale: 0.985 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
  },
};

export const dashSpring = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

/**
 * Interactive card/button wrapper with cursor-tracking radial spotlight sheen
 * and smooth spring lift/press feedback. Works with any element via `as`.
 */
export function SpotlightCard({
  as = 'div',
  children,
  className = '',
  onMouseMove,
  onMouseLeave,
  ...props
}) {
  const ref = useRef(null);
  const MotionTag = as === 'button' ? motion.button : motion.div;

  const handleMove = (e) => {
    const el = ref.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      el.style.setProperty('--my', `${e.clientY - rect.top}px`);
      el.style.setProperty('--spot-opacity', '1');
    }
    onMouseMove?.(e);
  };

  const handleLeave = (e) => {
    const el = ref.current;
    if (el) {
      el.style.setProperty('--spot-opacity', '0');
    }
    onMouseLeave?.(e);
  };

  return (
    <MotionTag
      ref={ref}
      variants={dashItem}
      whileHover={{ y: -3, transition: dashSpring }}
      whileTap={as === 'button' ? { scale: 0.985 } : undefined}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`pv-spotlight relative overflow-hidden ${className}`}
      {...props}
    >
      <span aria-hidden="true" className="pv-spotlight-layer" />
      <div className="relative z-10 h-full w-full">{children}</div>
    </MotionTag>
  );
}

/**
 * Smooth eased counter for KPI numbers (supports decimals & suffix).
 */
export function AnimatedCounter({ value, decimals = 0, suffix = '', duration = 0.9 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => controls.stop();
  }, [inView, value, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {decimals > 0 ? display.toFixed(decimals) : Math.round(display)}
      {suffix}
    </span>
  );
}
