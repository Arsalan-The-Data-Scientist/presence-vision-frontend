import { Fragment, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, CheckCircle2, ChevronDown, Search, XCircle } from "lucide-react";
import api from "../../../../../services/axios";

const COLORS = {
  green: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  yellow: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  red: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
};

const formatDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function AttendanceLogTable({ section, onBack }) {
  const [log, setLog] = useState(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");

  useEffect(() => {
    if (!section?.id) {
      setError("Missing section ID.");
      return;
    }

    const controller = new AbortController();
    setLog(null);
    setError("");
    setOpenId(null);

    api
      .get(`api/teacher/sections/${section.id}/attendance/`, {
        signal: controller.signal,
      })
      .then((res) => setLog(res.data))
      .catch((err) => {
        if (err?.name !== "CanceledError" && err?.code !== "ERR_CANCELED") {
          setError("Could not load the attendance log.");
        }
      });

    return () => controller.abort();
  }, [section?.id]);

  const meta = log?.section ?? section ?? {};
  const students = Array.isArray(log?.students) ? log.students : [];
  const sessions = Array.isArray(log?.sessions) ? log.sessions : [];
  const totalSessions = log?.total_days ?? log?.total_sessions ?? sessions.length;
  const createdLabel = formatDate(meta.created_at ?? meta.created_on);

  const avgPercentage = useMemo(() => {
    const valid = students
      .map((s) => s.percentage)
      .filter((p) => typeof p === "number" && !Number.isNaN(p));
    if (valid.length === 0) return null;
    const sum = valid.reduce((acc, v) => acc + v, 0);
    return (sum / valid.length).toFixed(1);
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((student) => {
      const matchesLevel = levelFilter === "all" || student.level === levelFilter;
      if (!matchesLevel) return false;
      if (!q) return true;
      return (
        String(student.name || "").toLowerCase().includes(q) ||
        String(student.registration_number || "").toLowerCase().includes(q)
      );
    });
  }, [students, query, levelFilter]);

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--fg)] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-5">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] transition-opacity hover:opacity-80"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to sections
            </button>

            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-0.5 text-xs font-semibold text-[var(--accent)]">
                {meta.course_code || "COURSE"}
              </span>
              <h2 className="text-xl font-semibold tracking-tight text-[var(--fg)]">
                {meta.course_name || meta.name || "Section"}
              </h2>
            </div>

            <p className="mt-1 text-xs text-[var(--muted)]">
              {meta.name ? `${meta.name}` : ""}
              {createdLabel ? ` · Created ${createdLabel}` : ""}
            </p>
          </div>

          {log && (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] px-4 py-2 text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Students
                </p>
                <p className="text-sm font-semibold text-[var(--fg)]">{students.length}</p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] px-4 py-2 text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Lecture Days
                </p>
                <p className="text-sm font-semibold text-[var(--fg)]">{totalSessions}</p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] px-4 py-2 text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Avg Rate
                </p>
                <p className="text-sm font-semibold text-[var(--fg)]">
                  {avgPercentage === null ? "—" : `${avgPercentage}%`}
                </p>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-5 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {!error && !log && (
          <div className="py-12 text-center text-sm text-[var(--muted)]">
            Loading attendance log…
          </div>
        )}

        {log && (
          <>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name or roll no…"
                  className="w-full rounded-full border border-[var(--line)] bg-[var(--bg)] py-2 pr-4 pl-10 text-xs text-[var(--fg)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all", label: "All" },
                  { id: "green", label: "Good" },
                  { id: "yellow", label: "Warning" },
                  { id: "red", label: "At Risk" },
                ].map((pill) => {
                  const active = levelFilter === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setLevelFilter(pill.id)}
                      className={`relative rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "border-transparent text-[var(--accent)]"
                          : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="pv-log-filter-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)]"
                        />
                      )}
                      <span className="relative z-10">{pill.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--line)]">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--line)] bg-[var(--bg)] text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      <th className="px-4 py-3.5">Roll No</th>
                      <th className="px-4 py-3.5">Student</th>
                      <th className="px-4 py-3.5">Attended</th>
                      <th className="px-4 py-3.5">Attendance</th>
                      <th className="px-4 py-3.5 text-right">Session log</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)] bg-[var(--surface)]">
                    {filteredStudents.map((student) => {
                      const records = Array.isArray(student.records) ? student.records : [];
                      const sessionLogs =
                        Array.isArray(student.session_logs) && student.session_logs.length > 0
                          ? student.session_logs
                          : sessions.length > 0
                            ? sessions.map((session) => {
                                const record = records.find(
                                  (item) => item.session_id === session.id
                                );
                                return {
                                  ...(record ?? {}),
                                  session_id: session.id,
                                  session_started_at: session.created_at,
                                  week: session.week,
                                };
                              })
                            : records;
                      const isOpen = openId === student.id;

                      return (
                        <Fragment key={student.id}>
                          <tr className="transition-colors hover:bg-[var(--bg)]/70">
                            <td className="px-4 py-3.5 font-mono text-xs text-[var(--muted)]">
                              {student.registration_number}
                            </td>
                            <td className="px-4 py-3.5 font-medium text-[var(--fg)]">
                              {student.name}
                            </td>
                            <td className="px-4 py-3.5 text-xs font-medium text-[var(--fg)]">
                              {student.attended} / {totalSessions}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
                                  COLORS[student.level] ??
                                  "border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]"
                                }`}
                              >
                                {student.percentage === null
                                  ? "No classes"
                                  : `${student.percentage}%`}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <button
                                type="button"
                                aria-expanded={isOpen}
                                onClick={() => setOpenId(isOpen ? null : student.id)}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                  isOpen
                                    ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)]"
                                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--accent-line)]"
                                }`}
                              >
                                <span>
                                  {isOpen
                                    ? "Hide log"
                                    : `Session log (${sessionLogs.length})`}
                                </span>
                                <ChevronDown
                                  className={`h-3.5 w-3.5 transition-transform ${
                                    isOpen ? "rotate-180" : ""
                                  }`}
                                />
                              </button>
                            </td>
                          </tr>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.tr
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="bg-[var(--bg)]/60"
                              >
                                <td colSpan={5} className="p-0">
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                                    className="overflow-hidden px-4 py-4"
                                  >
                                    {sessionLogs.length === 0 ? (
                                      <p className="text-xs text-[var(--muted)]">
                                        No sessions recorded yet.
                                      </p>
                                    ) : (
                                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                        {sessionLogs.map((entry, idx) => {
                                          const fallbackSession = sessions.find(
                                            (session) => session.id === entry.session_id
                                          );
                                          const startedAt =
                                            entry.session_started_at ??
                                            entry.created_at ??
                                            fallbackSession?.created_at;
                                          const weekNum =
                                            entry.week ?? fallbackSession?.week ?? 1;
                                          const joinedTime = formatTime(entry.joined_at);
                                          const present = Boolean(entry.present);
                                          return (
                                            <motion.div
                                              key={entry.session_id ?? `${student.id}-${idx}`}
                                              initial={{ opacity: 0, y: 8 }}
                                              animate={{ opacity: 1, y: 0 }}
                                              transition={{
                                                delay: Math.min(idx * 0.03, 0.24),
                                                duration: 0.25,
                                              }}
                                              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-xs transition-colors hover:border-[var(--accent-line)]"
                                            >
                                              <div className="min-w-0">
                                                <p className="font-semibold text-[var(--fg)]">
                                                  Week {weekNum}
                                                </p>
                                                <p className="truncate text-[var(--muted)]">
                                                  {formatDate(startedAt) ?? "—"}
                                                  {formatTime(startedAt)
                                                    ? ` · ${formatTime(startedAt)}`
                                                    : ""}
                                                </p>
                                              </div>
                                              <span
                                                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                                  present
                                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                                    : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                                                }`}
                                              >
                                                {present ? (
                                                  <>
                                                    <CheckCircle2 className="h-3 w-3" />
                                                    Present{joinedTime ? ` · ${joinedTime}` : ""}
                                                  </>
                                                ) : (
                                                  <>
                                                    <XCircle className="h-3 w-3" />
                                                    Absent
                                                  </>
                                                )}
                                              </span>
                                            </motion.div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </motion.div>
                                </td>
                              </motion.tr>
                            )}
                          </AnimatePresence>
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredStudents.length === 0 && (
                <p className="bg-[var(--surface)] p-6 text-center text-sm text-[var(--muted)]">
                  {students.length === 0
                    ? "No students enrolled yet."
                    : "No students match your current filter."}
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}