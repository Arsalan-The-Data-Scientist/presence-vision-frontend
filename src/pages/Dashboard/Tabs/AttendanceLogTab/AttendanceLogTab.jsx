import React, { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Calendar, Layers } from "lucide-react";
import api from "../../../../services/axios";
import AttendanceLogTable from "./Components/AttendanceLogTable";

const formatDate = (value) => {
  if (!value) return "Date unavailable";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Date unavailable";
  return d.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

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
      <div className="flex h-full w-full items-center justify-center text-[var(--muted)]">
        Loading sections...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full w-full items-center justify-center text-red-600">
        {error}
      </div>
    );
  }

  if (sections.length === 0) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center text-center">
        <Layers className="h-10 w-10 text-[var(--muted)]" />
        <p className="mt-3 text-base font-medium text-[var(--fg)]">No sections yet</p>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
        <h1 className="text-xl font-semibold text-[var(--fg)]">
          Attendance Logs · {sections.length} Sections
        </h1>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto pt-6 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((section, idx) => (
          <button
            key={section.id ?? section._id ?? `${section.name}-${idx}`}
            type="button"
            onClick={() => setSelectedSection(section)}
            className="group rounded-[2rem] border border-[var(--line)] bg-white p-6 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-[var(--accent-line)]"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
                {section.course_code || "COURSE"}
              </span>
              <ArrowUpRight className="h-4 w-4 text-[var(--muted)] transition-colors group-hover:text-[var(--accent)]" />
            </div>

            <h3 className="mt-4 text-lg font-semibold text-[var(--fg)]">
              {section.name || "Untitled Section"}
            </h3>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {section.course_name || "—"}
            </p>

            <div className="mt-4 flex items-center gap-2 text-xs text-[var(--muted)]">
              <Calendar className="h-3.5 w-3.5" />
              <span>
                Created {formatDate(section.created_at ?? section.created_on)}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}