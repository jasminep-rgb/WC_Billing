import React, { useState } from "react";
import axios from "axios";

function renderText(text) {
  // Simple markdown-like renderer
  const lines = text.split("\n");
  return lines.map((line, i) => {
    // Bold **text**
    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((p, j) => {
      if (p.startsWith("**") && p.endsWith("**")) {
        return <strong key={j}>{p.slice(2, -2)}</strong>;
      }
      // Italic *text*
      return p.split(/(\*[^*]+\*)/g).map((s, k) => {
        if (s.startsWith("*") && s.endsWith("*") && s.length > 2) {
          return <em key={k}>{s.slice(1, -1)}</em>;
        }
        return s;
      });
    });

    if (line.startsWith("• ") || line.startsWith("- ")) {
      return <li key={i} style={{ marginLeft: 16, listStyle: "disc" }}>{parts}</li>;
    }
    return <span key={i}>{parts}{i < lines.length - 1 && <br />}</span>;
  });
}

function ReportCards({ reports, onTrigger }) {
  if (!reports || reports.length === 0) return null;
  return (
    <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
      {reports.slice(0, 5).map((r, i) => (
        <div key={i} className="report-card">
          <div className="report-card-header">
            <span>📄</span>
            <span>{r.unique_id}</span>
            <span className={`status-badge ${r.status?.toLowerCase()}`} style={{ marginLeft: "auto" }}>
              {r.status}
            </span>
          </div>
          <div className="report-card-body">
            <div className="report-row">
              <label>Fund Family</label>
              <span>{r.fund_family}</span>
            </div>
            <div className="report-row">
              <label>Entity</label>
              <span>{r.entity}</span>
            </div>
            <div className="report-row">
              <label>Frequency</label>
              <span>{r.frequency}</span>
            </div>
            <div className="report-row">
              <label>File Name</label>
              <span style={{ fontFamily: "monospace", fontSize: 11 }}>{r.file_name}</span>
            </div>
            {r.dist_list_ops && (
              <div className="report-row">
                <label>Distribution</label>
                <span>{r.dist_list_ops}</span>
              </div>
            )}
          </div>
        </div>
      ))}
      {reports.length > 5 && (
        <div style={{ fontSize: 12, color: "#6c757d", padding: "4px 0" }}>
          +{reports.length - 5} more configurations
        </div>
      )}
    </div>
  );
}

function JobHistory({ jobs }) {
  if (!jobs || jobs.length === 0) {
    return <div style={{ fontSize: 13, color: "#6c757d", marginTop: 8 }}>No jobs found for this session.</div>;
  }
  return (
    <div style={{ marginTop: 10 }}>
      <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: "#f8f9fa" }}>
            <th style={{ padding: "6px 8px", textAlign: "left", borderBottom: "1px solid #dee2e6" }}>Report</th>
            <th style={{ padding: "6px 8px", textAlign: "left", borderBottom: "1px solid #dee2e6" }}>Period</th>
            <th style={{ padding: "6px 8px", textAlign: "left", borderBottom: "1px solid #dee2e6" }}>Status</th>
            <th style={{ padding: "6px 8px", textAlign: "left", borderBottom: "1px solid #dee2e6" }}>Time</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((j, i) => (
            <tr key={i}>
              <td style={{ padding: "6px 8px", borderBottom: "1px solid #f1f3f5" }}>{j.unique_id}</td>
              <td style={{ padding: "6px 8px", borderBottom: "1px solid #f1f3f5" }}>{j.period}</td>
              <td style={{ padding: "6px 8px", borderBottom: "1px solid #f1f3f5" }}>
                <span className={`status-badge triggered`}>{j.status}</span>
              </td>
              <td style={{ padding: "6px 8px", borderBottom: "1px solid #f1f3f5", color: "#6c757d" }}>
                {new Date(j.triggered_at).toLocaleTimeString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function MessageBubble({ message, sessionId, onAction }) {
  const { role, text, action, data } = message;
  const isBot = role === "bot";
  const [confirmed, setConfirmed] = useState(false);

  const handleConfirmTrigger = async () => {
    if (!data) return;
    setConfirmed(true);
    try {
      const params = new URLSearchParams({
        entity: data.entity || "",
        fund_family: data.fund_family || "",
        period: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
        session_id: sessionId,
      });
      await axios.post(`/jobs/trigger?${params}`);
      onAction(`Yes, proceed with ${data.fund_family}`);
    } catch (e) {
      onAction("Yes");
    }
  };

  return (
    <div className={`message-row ${isBot ? "bot" : "user"}`}>
      <div className="message-avatar">{isBot ? "✦" : "👤"}</div>
      <div className="message-bubble">
        <div>{renderText(text)}</div>

        {/* Lookup results */}
        {action === "lookup_reports" && data?.reports && (
          <ReportCards reports={data.reports} />
        )}

        {/* Job history */}
        {action === "show_jobs" && data?.jobs && (
          <JobHistory jobs={data.jobs} />
        )}

        {/* Triggered confirmation */}
        {action === "trigger_report" && data?.triggered && (
          <div style={{ marginTop: 10 }}>
            {data.triggered.map((t, i) => (
              <div key={i} className="report-card">
                <div className="report-card-header">
                  <span>🚀</span>
                  <span>{t.unique_id}</span>
                  <span className="status-badge triggered" style={{ marginLeft: "auto" }}>Triggered</span>
                </div>
                <div className="report-card-body">
                  <div className="report-row">
                    <label>File</label>
                    <span style={{ fontFamily: "monospace", fontSize: 11 }}>{t.file_name}</span>
                  </div>
                  <div className="report-row">
                    <label>Period</label>
                    <span>{data.period}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Clarify action – show confirm buttons */}
        {action === "clarify" && data?.entity && data?.fund_family && !confirmed && (
          <div className="action-buttons">
            <button className="btn btn-primary" onClick={handleConfirmTrigger}>
              ✓ Yes, proceed
            </button>
            <button className="btn btn-outline" onClick={() => onAction("No, cancel")}>
              ✕ No, cancel
            </button>
          </div>
        )}

        {/* Quick action buttons */}
        {action === "general" && (
          <div className="action-buttons" style={{ marginTop: 12 }}>
            {[
              "Generate WC report for Asia Buyout",
              "Show report schedule for GCP",
              "List all ME reports",
            ].map((q) => (
              <button key={q} className="btn btn-outline" onClick={() => onAction(q)}>
                {q}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
