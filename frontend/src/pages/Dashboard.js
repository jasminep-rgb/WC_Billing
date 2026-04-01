import React, { useEffect, useState } from "react";
import axios from "axios";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      axios.get("/dashboard/stats"),
      axios.get("/reports?status=Active"),
      axios.get("/jobs"),
    ]).then(([s, r, j]) => {
      setStats(s.data);
      setReports(r.data.slice(0, 10));
      setJobs(j.data.slice(0, 10));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="page-container" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "#6c757d", fontSize: 14 }}>Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-title">Dashboard</div>

      {/* Stats */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Total Configurations</div>
          <div className="stat-value">{stats?.total_reports ?? "—"}</div>
          <div className="stat-sub">Across all entities</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Reports</div>
          <div className="stat-value" style={{ color: "#28a745" }}>{stats?.active ?? "—"}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Inactive Reports</div>
          <div className="stat-value" style={{ color: "#dc3545" }}>{stats?.inactive ?? "—"}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Jobs Today</div>
          <div className="stat-value">{stats?.jobs_today ?? 0}</div>
        </div>
      </div>

      {/* By entity */}
      {stats?.by_entity && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header">Reports by Entity</div>
          <div className="card-body" style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
            {stats.by_entity.map((e) => (
              <div key={e.entity} style={{ textAlign: "center" }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: "#0f2240" }}>{e.count}</div>
                <div style={{ fontSize: 13, color: "#6c757d" }}>{e.entity}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active reports */}
      <div className="card">
        <div className="card-header">Active Report Configurations</div>
        <div style={{ overflowX: "auto" }}>
          {reports.length === 0 ? (
            <div style={{ padding: 16, fontSize: 13, color: "#6c757d" }}>No active reports found.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Entity</th>
                  <th>Fund Family</th>
                  <th>Unique ID</th>
                  <th>Frequency</th>
                  <th>Status</th>
                  <th>Distribution</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.entity}</strong></td>
                    <td>{r.fund_family}</td>
                    <td style={{ fontFamily: "monospace", fontSize: 12 }}>{r.unique_id}</td>
                    <td>{r.frequency}</td>
                    <td><span className={`status-badge ${r.status?.toLowerCase()}`}>{r.status}</span></td>
                    <td style={{ fontSize: 12, color: "#6c757d" }}>{r.dist_list_ops}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Recent jobs */}
      <div className="card">
        <div className="card-header">Recent Jobs</div>
        <div>
          {jobs.length === 0 ? (
            <div style={{ padding: 16, fontSize: 13, color: "#6c757d" }}>
              No jobs triggered yet. Use the AI Chat to generate reports.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Entity</th>
                  <th>Fund Family</th>
                  <th>Unique ID</th>
                  <th>Period</th>
                  <th>Status</th>
                  <th>Triggered At</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td>{j.entity}</td>
                    <td>{j.fund_family}</td>
                    <td style={{ fontFamily: "monospace", fontSize: 12 }}>{j.unique_id}</td>
                    <td>{j.period}</td>
                    <td><span className="status-badge triggered">{j.status}</span></td>
                    <td style={{ fontSize: 12, color: "#6c757d" }}>
                      {new Date(j.triggered_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
