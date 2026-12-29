import { Fragment, useEffect, useState } from "react";
import api from "../../../../../services/axios";

const COLORS = {
  green: "bg-emerald-50 text-emerald-700 border-emerald-200",
  yellow: "bg-amber-50 text-amber-700 border-amber-200",
  red: "bg-red-50 text-red-700 border-red-200",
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
  const totalSessions = log?.total_sessions ?? sessions.length;
  const createdLabel = formatDate(meta.created_at ?? meta.created_on);

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6 text-gray-900 shadow-sm">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 text-sm font-semibold text-sky-600"
      >
        ← Back to sections
      </button>

      <h2 className="text-2xl font-semibold">
        {meta.course_name || meta.name || "Section"}
      </h2>
      <p className="mb-5 text-sm text-gray-500">
        {meta.course_code || "COURSE"}
        {meta.name ? ` · ${meta.name}` : ""}
        {createdLabel ? ` · Created ${createdLabel}` : ""}
        {log && ` · ${students.length} students · ${totalSessions} sessions held`}
      </p>

      {error && <p className="text-red-600">{error}</p>}
      {!error && !log && <p className="text-gray-500">Loading…</p>}

      {log && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-gray-500">
              <tr className="border-b">
                <th className="p-3">Roll No</th>
                <th className="p-3">Student</th>
                <th className="p-3">Attended</th>
                <th className="p-3">Attendance</th>
                <th className="p-3">
                  <span className="sr-only">Session log</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => {
                const records = Array.isArray(student.records) ? student.records : [];
                return (
                  <Fragment key={student.id}>
                    <tr className="border-b">
                      <td className="p-3 font-mono">{student.registration_number}</td>
                      <td className="p-3 font-medium">{student.name}</td>
                      <td className="p-3">
                        {student.attended} / {totalSessions}
                      </td>
                      <td className="p-3">
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                            COLORS[student.level] ?? "text-gray-500"
                          }`}
                        >
                          {student.percentage === null
                            ? "No classes"
                            : `${student.percentage}%`}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          aria-expanded={openId === student.id}
                          onClick={() =>
                            setOpenId(openId === student.id ? null : student.id)
                          }
                          className="rounded-full bg-gray-900 px-4 py-1.5 text-xs font-semibold text-white"
                        >
                          {openId === student.id ? "Hide log" : "Session log"}
                        </button>
                      </td>
                    </tr>

                    {openId === student.id && (
                      <tr className="border-b bg-gray-50">
                        <td colSpan={5} className="p-3">
                          {sessions.length === 0 && (
                            <p className="text-gray-500">No sessions yet.</p>
                          )}
                          <ul className="space-y-1">
                            {sessions.map((session) => {
                              const record = records.find(
                                (r) => r.session_id === session.id
                              );
                              const joinedTime = formatTime(record?.joined_at);
                              return (
                                <li
                                  key={session.id}
                                  className="flex flex-wrap justify-between gap-2 rounded-xl bg-white px-4 py-2"
                                >
                                  <span>
                                    Week {session.week} ·{" "}
                                    {formatDate(session.created_at) ?? "—"},{" "}
                                    {formatTime(session.created_at)}
                                  </span>
                                  <span
                                    className={
                                      record?.present
                                        ? "text-emerald-700"
                                        : "text-red-700"
                                    }
                                  >
                                    {record?.present
                                      ? `Present${joinedTime ? ` · joined ${joinedTime}` : ""}`
                                      : "Absent"}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          {students.length === 0 && (
            <p className="p-4 text-center text-gray-500">
              No students enrolled yet.
            </p>
          )}
        </div>
      )}
    </div>
  );
}