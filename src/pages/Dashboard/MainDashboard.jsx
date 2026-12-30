import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Layers, ClipboardList, ShieldX, Loader2 } from 'lucide-react';
import OverviewTab from './Tabs/OverviewTab';
import SectionsTab from './Tabs/SectionsTab/SectionsTab';
import EnrollmentTab from './Tabs/EnrollmentTab/EnrollmentTab';
import AttendanceTab from './Tabs/AttendanceTab/AttendanceTab';
import AttendanceLogTab from './Tabs/AttendanceLogTab/AttendanceLogTab';
import api from '../../services/axios';
import { THEME } from '../../pages/theme';
import { ThemeToggle } from '../../components/ThemeToggle';

/* ── Nav config ─────────────────────────────────────────────── */
const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, blurb: 'Welcome back, Instructor' },
  { id: 'sections', label: 'Sections', icon: Layers, blurb: 'Manage your class sections' },
  { id: 'enrollment', label: 'Enrollment', icon: Layers, blurb: 'Enroll Students In Sections' },
  { id: 'attendance', label: 'Attendance', icon: Layers, blurb: 'Strat Section Attendance' },
  { id: 'attendance-log', label: 'Attendance Log', icon: ClipboardList, blurb: 'View Section Attendance Logs' },
];

/* ── Tab registry: id → component ───────────────────────────── */
const TAB_COMPONENTS = {
  overview: OverviewTab,
  sections: SectionsTab,
  enrollment: EnrollmentTab,
  attendance: AttendanceTab,
  'attendance-log': AttendanceLogTab,
};

function MainDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [staffDetails, setStaffDetails] = useState({});
  const [fetchingStaffDetails, setFetchingStaffDetails] = useState(true);
  const [accessGranted, setAccessGranted] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let canceled = false;

    (async () => {
      try {
        const response = await api.get('api/teacher/details', {
          signal: controller.signal,
        });

        if (canceled) return;

        // Access granted only if the request succeeded
        setStaffDetails(response.data);
        setAccessGranted(true);
      } catch (error) {
        if (canceled) return;

        if (error?.name !== 'CanceledError') {
          console.log(error);

          // Access denied on any real error (401, 403, network, etc.)
          setAccessGranted(false);
        }
      } finally {
        if (!canceled) setFetchingStaffDetails(false);
      }
    })();

    return () => {
      canceled = true;
      controller.abort();
    };
  }, []);

  /* ── 1. LOADING STATE ───────────────────────────────────────── */
  if (fetchingStaffDetails) {
    return (
      <section style={THEME} className="w-full h-screen grid place-items-center bg-[var(--bg)] text-[var(--fg)] antialiased font-['Poppins',sans-serif]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 size={36} className="text-[var(--accent)] animate-spin" />
          <p className="text-sm text-[var(--muted)] tracking-wide">Fetching Details...</p>
        </div>
      </section>
    );
  }

  /* ── 2. ACCESS DENIED ───────────────────────────────────────── */
  if (!accessGranted) {
    return (
      <section style={THEME} className="w-full h-screen grid place-items-center bg-[var(--bg)] text-[var(--fg)] antialiased font-['Poppins',sans-serif]">
        <div className="flex flex-col items-center gap-5 text-center px-6">
          <div className="h-16 w-16 rounded-2xl grid place-items-center border border-rose-500/20 bg-rose-500/10 shadow-sm">
            <ShieldX size={30} className="text-rose-600" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg)]">Access Denied</h1>
            <p className="text-sm text-[var(--muted)] mt-1.5 max-w-xs">
              You don't have permission to view this dashboard. Contact your administrator.
            </p>
          </div>
        </div>
      </section>
    );
  }

  /* ── 3. GRANTED → DASHBOARD ─────────────────────────────────── */
  const activeNav = NAV.find((item) => item.id === activeTab) ?? NAV[0];
  const ActiveTabComponent = TAB_COMPONENTS[activeTab] ?? OverviewTab;

  return (
    <section style={THEME} className="w-full h-screen flex items-stretch bg-[var(--bg)] text-[var(--fg)] antialiased [overflow-x:clip] font-['Poppins',sans-serif]">

      {/* ── Sidebar ── */}
      <aside className="
        w-16 sm:w-20 lg:w-64
        shrink-0 h-full
        border-r border-[var(--line)] bg-[var(--surface-70)] backdrop-blur-xl
        flex flex-col p-3 sm:p-4 lg:p-6
        transition-[width] duration-300
      ">
        <motion.div
          whileHover={{ x: 2 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="flex items-center justify-center lg:justify-start gap-2.5 mb-8 lg:mb-10 lg:px-2 select-none"
        >
          <motion.span
            whileHover={{ rotate: 8, scale: 1.08 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            className="grid h-9 w-9 place-items-center"
          >
            <img src="/logo.png" className="w-9/10 h-9/10 object-center object-contain" alt="" />
          </motion.span>
          <h2 className="hidden lg:block text-base font-semibold tracking-tight whitespace-nowrap text-[var(--fg)]">
            Presence
          </h2>
        </motion.div>

        <nav className="flex flex-col gap-2">
          {NAV.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <motion.button
                key={id}
                onClick={() => setActiveTab(id)}
                title={label}
                whileHover={{ x: active ? 0 : 3 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                className={`relative group flex items-center justify-center lg:justify-start gap-3 rounded-2xl
                  px-3 lg:px-4 py-3 text-sm font-medium transition-colors duration-200 border border-transparent cursor-pointer ${
                    active
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--card)]/70'
                  }`}
              >
                {active && (
                  <motion.span
                    layoutId="pv-dash-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-2xl border border-[var(--accent-line)] bg-[var(--accent-soft)] shadow-sm"
                  />
                )}
                <Icon
                  size={18}
                  className={`relative z-10 shrink-0 transition-transform duration-200 ${
                    active
                      ? 'text-[var(--accent)] scale-105'
                      : 'text-[var(--muted)] group-hover:text-[var(--fg)] group-hover:scale-105'
                  }`}
                />
                <span className="relative z-10 hidden lg:inline whitespace-nowrap">{label}</span>
              </motion.button>
            );
          })}
        </nav>
      </aside>

      {/* ── Main Column ── */}
      <div className="flex-1 h-full flex flex-col min-w-0 bg-[var(--bg)] pv-dash-canvas">

        <header className="h-20 shrink-0 border-b border-[var(--line)] flex items-center justify-between px-8 bg-[var(--surface-50)] backdrop-blur-md">
          <div className="overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeNav.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                <h1 className="text-xl font-semibold tracking-tight capitalize text-[var(--fg)]">{activeNav.label}</h1>
                <p className="text-xs text-[var(--muted)] mt-0.5">{activeNav.blurb}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-4">
            <ThemeToggle />
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[var(--accent)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
              Fall 2026
            </span>
            <motion.div
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 450, damping: 22 }}
              className="h-9 w-9 rounded-full bg-[var(--accent)] text-white grid place-items-center text-sm font-semibold shadow-sm cursor-default select-none"
            >
              A
            </motion.div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12, scale: 0.992 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.995 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full"
            >
              <ActiveTabComponent
                isActive
                staffDetails={staffDetails}
                fetchingStaffDetails={fetchingStaffDetails}
              />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </section>
  );
}

export default MainDashboard;