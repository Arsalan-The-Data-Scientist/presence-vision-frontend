import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ArrowUpRight, ScanFace, Check, Users } from 'lucide-react';
import { SpotlightCard } from '../components/DashboardEffects';

const HOLD_DURATION = 1100; // ms

function playLockTone() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(990, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    osc.onended = () => ctx.close();
  } catch {
    // Ignore autoplay or audio hardware restrictions
  }
}

export function HoldSectionCard({ section, onOpen, actionLabel, mode = 'enroll' }) {
  const [progress, setProgress] = useState(0); // 0..1
  const [holding, setHolding] = useState(false);
  const [locked, setLocked] = useState(false);

  const rafRef = useRef(null);
  const lockTimerRef = useRef(null);
  const startTimeRef = useRef(null);
  const completedRef = useRef(false);
  const touchStartYRef = useRef(null);

  const onOpenRef = useRef(onOpen);
  const sectionRef = useRef(section);
  onOpenRef.current = onOpen;
  sectionRef.current = section;

  const stopHold = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startTimeRef.current = null;
    touchStartYRef.current = null;
    setHolding(false);
    if (!completedRef.current) {
      setProgress(0);
    }
  }, []);

  const tick = useCallback((now) => {
    if (startTimeRef.current === null) startTimeRef.current = now;
    const elapsed = now - startTimeRef.current;
    const next = Math.min(elapsed / HOLD_DURATION, 1);
    setProgress(next);

    if (next >= 1) {
      completedRef.current = true;
      rafRef.current = null;
      setHolding(false);
      setLocked(true);
      playLockTone();

      lockTimerRef.current = setTimeout(() => {
        lockTimerRef.current = null;
        onOpenRef.current?.(sectionRef.current);
        completedRef.current = false;
        setLocked(false);
        setProgress(0);
      }, 220);
      return;
    }

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startHold = useCallback(
    (e) => {
      if (e.type === 'mousedown' && e.button !== 0) return;
      if (completedRef.current || locked) return;
      if (e.type === 'touchstart' && e.touches?.[0]) {
        touchStartYRef.current = e.touches[0].clientY;
      }
      stopHold();
      setHolding(true);
      rafRef.current = requestAnimationFrame(tick);
    },
    [locked, stopHold, tick]
  );

  const handleTouchMove = useCallback(
    (e) => {
      if (!holding || touchStartYRef.current === null || !e.touches?.[0]) return;
      if (Math.abs(e.touches[0].clientY - touchStartYRef.current) > 12) {
        stopHold();
      }
    },
    [holding, stopHold]
  );

  useEffect(() => {
    const onRelease = () => stopHold();
    window.addEventListener('mouseup', onRelease);
    window.addEventListener('touchend', onRelease);
    window.addEventListener('touchcancel', onRelease);
    return () => {
      window.removeEventListener('mouseup', onRelease);
      window.removeEventListener('touchend', onRelease);
      window.removeEventListener('touchcancel', onRelease);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    };
  }, [stopHold]);

  const active = holding || locked;
  const pct = Math.round(progress * 100);

  const enrolledCount = Array.isArray(section.enrolled_students)
    ? section.enrolled_students.length
    : (section.enrolled_count ?? section.students_count ?? 0);

  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const bracketInset = Math.round(14 - progress * 8);

  const statusText = locked
    ? 'NODE LOCKED'
    : holding
      ? pct < 45
        ? 'SCANNING SECTION…'
        : pct < 85
          ? 'VERIFYING ROSTER…'
          : 'RELEASING LOCK…'
      : actionLabel;

  return (
    <SpotlightCard
      as="button"
      onMouseDown={startHold}
      onMouseLeave={stopHold}
      onTouchStart={startHold}
      onTouchMove={handleTouchMove}
      onTouchEnd={stopHold}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          startHold(e);
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') stopHold();
      }}
      className={`group relative overflow-hidden select-none text-left rounded-[2rem] border bg-white p-6 cursor-pointer transition-[transform,box-shadow,border-color] duration-200 ${
        locked
          ? 'scale-[0.99] border-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.18)]'
          : holding
            ? 'scale-[0.985] border-[var(--accent)] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.18)]'
            : 'border-[var(--line)] shadow-[0_20px_50px_-25px_rgba(0,0,0,0.08)] hover:-translate-y-1 hover:border-[var(--accent-line)] hover:shadow-xl'
      }`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: active ? 0.45 : 0,
          backgroundImage: 'radial-gradient(var(--accent-line) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-colors duration-200"
        style={{
          background: locked
            ? 'linear-gradient(135deg, rgba(16,185,129,0.14), rgba(16,185,129,0.04))'
            : `linear-gradient(90deg, var(--accent-soft) ${pct}%, transparent ${pct + 8}%)`,
          opacity: active ? 0.85 : 0,
        }}
      />

      {active && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 z-20 h-[2px]"
          style={{
            top: `${locked ? 50 : progress * 100}%`,
            background: locked
              ? 'rgb(16, 185, 129)'
              : 'linear-gradient(90deg, transparent, var(--accent), transparent)',
            boxShadow: locked
              ? '0 0 14px rgba(16, 185, 129, 0.9)'
              : '0 0 14px var(--accent)',
          }}
        />
      )}

      {(['tl', 'tr', 'bl', 'br']).map((corner) => {
        const isTop = corner.startsWith('t');
        const isLeft = corner.endsWith('l');
        return (
          <span
            key={corner}
            aria-hidden="true"
            className="pointer-events-none absolute z-20 h-4 w-4 transition-opacity duration-150"
            style={{
              opacity: active ? 1 : 0,
              top: isTop ? bracketInset : 'auto',
              bottom: !isTop ? bracketInset : 'auto',
              left: isLeft ? bracketInset : 'auto',
              right: !isLeft ? bracketInset : 'auto',
              borderTop: isTop ? `2px solid ${locked ? '#10b981' : 'var(--accent)'}` : 'none',
              borderBottom: !isTop ? `2px solid ${locked ? '#10b981' : 'var(--accent)'}` : 'none',
              borderLeft: isLeft ? `2px solid ${locked ? '#10b981' : 'var(--accent)'}` : 'none',
              borderRight: !isLeft ? `2px solid ${locked ? '#10b981' : 'var(--accent)'}` : 'none',
              borderRadius:
                corner === 'tl'
                  ? '6px 0 0 0'
                  : corner === 'tr'
                    ? '0 6px 0 0'
                    : corner === 'bl'
                      ? '0 0 0 6px'
                      : '0 0 6px 0',
            }}
          />
        );
      })}

      <div className="relative z-10 flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
          <ScanFace size={13} />
          {section.course_code || 'COURSE'}
        </span>

        <div className="relative grid h-10 w-10 place-items-center">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 40 40" aria-hidden="true">
            <circle
              cx="20"
              cy="20"
              r={radius}
              fill="none"
              stroke="var(--line)"
              strokeWidth="2.5"
              opacity={active ? 0.9 : 0.35}
            />
            <circle
              cx="20"
              cy="20"
              r={radius}
              fill="none"
              stroke={locked ? '#10b981' : 'var(--accent)'}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>

          <span
            className={`grid h-7 w-7 place-items-center rounded-full transition-colors duration-200 ${
              locked
                ? 'bg-emerald-500 text-white'
                : holding
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--card)] text-[var(--muted)] group-hover:bg-[var(--accent)] group-hover:text-white'
            }`}
          >
            {locked ? <Check size={14} strokeWidth={2.5} /> : <ArrowUpRight size={14} />}
          </span>
        </div>
      </div>

      <h3 className="relative z-10 mt-4 text-lg font-semibold text-[var(--fg)] leading-snug group-hover:text-[var(--accent)] transition-colors">
        {section.name || 'Untitled Section'}
      </h3>

      <p className="relative z-10 mt-1 text-sm text-[var(--muted)] line-clamp-2">
        {section.course_name || '—'}
      </p>

      <div className="relative z-10 mt-5 h-px w-full bg-[var(--line)]" />

      <div className="relative z-10 mt-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)]">
            {(section.name || '?').trim().charAt(0).toUpperCase()}
          </div>
          <span
            className={`text-xs font-medium truncate ${
              locked
                ? 'text-emerald-600 font-semibold'
                : holding
                  ? 'text-[var(--accent)] font-semibold'
                  : 'text-[var(--muted)]'
            }`}
          >
            {statusText}
          </span>
        </div>

        {active ? (
          <span className="shrink-0 text-[11px] font-mono tabular-nums text-[var(--muted)]">
            {pct}%
          </span>
        ) : mode === 'enroll' ? (
          <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)] tabular-nums">
            <Users size={11} />
            {enrolledCount}
          </span>
        ) : (
          <span className="shrink-0 text-[11px] font-mono tabular-nums text-[var(--muted)]">
            LIVE · {(HOLD_DURATION / 1000).toFixed(1)}s
          </span>
        )}
      </div>
    </SpotlightCard>
  );
}

export default HoldSectionCard;