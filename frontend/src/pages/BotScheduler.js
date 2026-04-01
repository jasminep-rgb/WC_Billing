import React, { useEffect, useState } from "react";
import axios from "axios";

export default function BotScheduler() {
  const [reports, setReports] = useState([]);
  const [entity, setEntity] = useState("ALL");
  const [entities, setEntities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get("/reports/entities").then((r) => setEntities(r.data));
    fetchReports("ALL");
  }, []);

  const fetchReports = (ent) => {
    setLoading(true);
    const url = ent === "ALL" ? "/reports" : `/reports?entity=${ent}`;
    axios.get(url).then((r) => {
      setReports(r.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  const handleEntityChange = (e) => {
    setEntity(e.target.value);
    fetchReports(e.target.value);
  };

  return (
    <div className="page-container">
      <div className="page-title">Bot Scheduler</div>

      <div style={{ marginBottom: 16, display: "flex", gap: 12, alignItems: "center" }}>
        <label style={{ fontSize: 13, color: "#6c757d" }}>Filter by Entity:</label>
        <select
          value={entity}
          onChange={handleEntityChange}
          style={{
            padding: "6px 12px", borderRadius: 6, border: "1px solid #dee2e6",
            fontSize: 13, outline: "none"
          }}
        >
          <option value="ALL">All Entities</option>
          {entities.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
        <span style={{ fontSize: 12, color: "#adb5bd" }}>
          {reports.length} configuration{reports.length !== 1 ? "s" : ""} found
        </span>
      </div>

      <div className="card">
        <div className="card-header">WC Report Schedule</div>
        {loading ? (
          <div style={{ padding: 16, fontSize: 13, color: "#6c757d" }}>Loading...</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Entity</th>
                  <th>Fund Family</th>
                  <th>GL BU</th>
                  <th>PCBU</th>
                  <th>Unique ID</th>
                  <th>Frequency</th>
                  <th>Status</th>
                  <th>File Name</th>
                  <th>Ops Distribution</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.entity}</strong></td>
                    <td>{r.fund_family}</td>
                    <td>{r.gl_bu}</td>
                    <td>{r.pcbu}</td>
                    <td style={{ fontFamily: "monospace", fontSize: 11 }}>{r.unique_id}</td>
                    <td>{r.frequency}</td>
                    <td>
                      <span className={`status-badge ${r.status?.toLowerCase()}`}>{r.status}</span>
                    </td>
                    <td style={{ fontFamily: "monospace", fontSize: 11, maxWidth: 200, wordBreak: "break-all" }}>
                      {r.file_name}
                    </td>
                    <td style={{ fontSize: 11, color: "#6c757d", maxWidth: 180 }}>
                      {r.dist_list_ops}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
