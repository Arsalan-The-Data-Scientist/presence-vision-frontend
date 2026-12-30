import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Layers, RefreshCw } from "lucide-react";
import api from "../../../../services/axios";
import AttendanceLogTable from "./Components/AttendanceLogTable";
import { SpotlightCard, dashStagger } from "../../components/DashboardEffects";

export default function AttendanceLogTab({ isActive = true }) {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedSection, setSelectedSection] = useState(null);

  const loadSections = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("api/teacher/sections", { signal });
      const data = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.sections)
          ? res.data.sections
          : [];
      setSections(data);
    } catch (err) {
      if (err?.name !== "CanceledError" && err?.code !== "ERR_CANCELED") {
        setError("Could not load sections.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isActive) return;
    const controller = new AbortController();
    loadSections(controller.signal);
    return () => controller.abort();
  }, [isActive, loadSections]);

  if (selectedSection) {
    return (
      <AttendanceLogTable
        section={selectedSection}
        onBack={() => setSelectedSection(null)}
      />
    );
  }

  if (loading && sections.length === 0) {
    return (
      <div className="flex h-64 w-full items-center justify-center rounded-[2rem] border border-[var(--line)] bg-[var(--surface-80)] text-sm text-[var(--muted)]">
        Loading sections…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-64 w-full flex-col items-center justify-center gap-3 rounded-[2rem] border border-rose-500/20 bg-rose-500/5 p-6 text-center">
        <p className="text-sm font-medium text-rose-700 dark:text-rose-300">{error}</p>
        <button
          type="button"
          onClick={() => loadSections()}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent-line)]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  if (sections.length === 0) {
    return (
      <div className="flex h-64 w-full flex-col items-center justify-center rounded-[2rem] border border-[var(--line)] bg-[var(--surface-80)] p-6 text-center">
        <Layers className="h-10 w-10 text-[var(--muted)]" />
        <p className="mt-3 text-base font-semibold text-[var(--fg)]">No sections yet</p>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Create a section first to inspect attendance logs.
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--fg)]">
          Total Sections - {sections.length}
        </h2>

        <button
          type="button"
          onClick={() => loadSections()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[var(--accent-line)] hover:text-[var(--accent)] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <motion.div
        variants={dashStagger}
        initial="hidden"
        animate="show"
        className="flex flex-wrap items-start gap-6"
      >
        {sections.map((section, idx) => {
          const title = section.name || "Untitled Section";
          const initial = (
            section.teacher?.username?.[0] ||
            title?.[0] ||
            "S"
          ).toUpperCase();

          return (
            <SpotlightCard
              as="button"
              key={section.id ?? section._id ?? `${title}-${idx}`}
              type="button"
              onClick={() => setSelectedSection(section)}
              className="group w-full max-w-[440px] rounded-[2rem] border border-[var(--line)] bg-[var(--surface)] p-7 text-left shadow-sm transition-[border-color,box-shadow] duration-200 hover:border-[var(--accent-line)] hover:shadow-md cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--accent)]">
                  {section.course_code || "COURSE"}
                </span>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--bg)] text-[var(--fg)] transition-all duration-300 group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent)] group-hover:rotate-12">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>

              <h3 className="mt-5 text-xl font-semibold tracking-tight text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                {title}
              </h3>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {section.course_name || "—"}
              </p>

              <div className="mt-6 flex items-center gap-3 border-t border-[var(--line)] pt-4">
                <span className="grid h-7 w-7 place-items-center rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)]">
                  {initial}
                </span>
                <span className="text-sm text-[var(--muted)] transition-colors group-hover:text-[var(--fg)]">
                  Tap to view attendance log
                </span>
              </div>
            </SpotlightCard>
          );
        })}
      </motion.div>
    </div>
  );
}