import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

const ThemeContext = createContext(undefined);
const STORAGE_KEY = 'theme';

function getSystemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function resolveEffectiveTheme(theme) {
  return theme === 'system' ? getSystemTheme() : theme;
}

function applyRootTheme(effective) {
  const root = document.documentElement;
  root.classList.toggle('dark', effective === 'dark');
  root.style.colorScheme = effective;
}

function buildLiquidBlobKeyframes(x, y, endRadius) {
  const POINTS = 48;
  const STEPS = 10;
  // Slightly overshoot endRadius so the deepest inward trough still clears every corner
  const maxR = endRadius * 1.28;
  const keyframes = [];

  for (let s = 0; s <= STEPS; s++) {
    const t = s / STEPS;
    // Ease progress so the droplet accelerates smoothly then settles gently
    const eased = 1 - Math.pow(1 - t, 2.2);
    const baseR = t === 0 ? 0 : eased * maxR;
    // Organic wobble peaks mid-spread and smooths out to 0 at start & end
    const wobble = Math.sin(t * Math.PI);
    const phase = t * Math.PI * 1.6;

    const coords = [];
    for (let i = 0; i < POINTS; i++) {
      const theta = (i / POINTS) * Math.PI * 2;
      const lobe =
        0.13 * Math.sin(3 * theta + phase) +
        0.08 * Math.cos(5 * theta - phase * 1.25) +
        0.04 * Math.sin(7 * theta + phase * 0.7);
      const r = Math.max(0, baseR * (1 + wobble * lobe));
      const px = x + Math.cos(theta) * r;
      const py = y + Math.sin(theta) * r;
      coords.push(`${px.toFixed(1)}px ${py.toFixed(1)}px`);
    }

    keyframes.push({
      clipPath: `polygon(${coords.join(', ')})`,
      offset: t,
    });
  }

  return keyframes;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'light' || saved === 'dark' || saved === 'system'
        ? saved
        : 'system';
    } catch {
      return 'system';
    }
  });

  const [resolvedTheme, setResolvedTheme] = useState(() =>
    resolveEffectiveTheme(theme)
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const syncTheme = () => {
      const effective =
        theme === 'system'
          ? mediaQuery.matches
            ? 'dark'
            : 'light'
          : theme;

      applyRootTheme(effective);
      setResolvedTheme(effective);
    };

    syncTheme();
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {}

    // Live-sync with OS changes only while following system preference
    if (theme === 'system') {
      mediaQuery.addEventListener('change', syncTheme);
      return () => mediaQuery.removeEventListener('change', syncTheme);
    }
  }, [theme]);

  const setTheme = useCallback((nextTheme, event) => {
    const nextEffective = resolveEffectiveTheme(nextTheme);
    const currentEffective = document.documentElement.classList.contains('dark')
      ? 'dark'
      : 'light';

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (
      nextEffective === currentEffective ||
      typeof document.startViewTransition !== 'function' ||
      reducedMotion
    ) {
      setThemeState(nextTheme);
      return;
    }

    // Pour the liquid blob directly from the clicked toggle button
    let x = window.innerWidth / 2;
    let y = 0;
    if (event?.currentTarget?.getBoundingClientRect) {
      const rect = event.currentTarget.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    } else if (
      typeof event?.clientX === 'number' &&
      typeof event?.clientY === 'number'
    ) {
      x = event.clientX;
      y = event.clientY;
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    root.classList.add('theme-transitioning');

    const transition = document.startViewTransition(() => {
      flushSync(() => {
        setThemeState(nextTheme);
        setResolvedTheme(nextEffective);
      });
      applyRootTheme(nextEffective);
    });

    transition.ready
      .then(() => {
        root.animate(buildLiquidBlobKeyframes(x, y, endRadius), {
          duration: 820,
          easing: 'linear', // curve is baked into the blob keyframes
          fill: 'forwards',
          pseudoElement: '::view-transition-new(root)',
        });
      })
      .catch(() => {});

    transition.finished.finally(() => {
      root.classList.remove('theme-transitioning');
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}