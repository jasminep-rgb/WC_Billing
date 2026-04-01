import React, { useState } from "react";

export default function HistoryPanel({
  sessions,
  currentSessionId,
  setCurrentSessionId,
  historyTab,
  setHistoryTab,
  onClose,
}) {
  const [search, setSearch] = useState("");

  const filtered = sessions.filter((s) =>
    s.title?.toLowerCase().includes(search.toLowerCase())
  );

  const formatTime = (ts) => {
    const d = new Date(ts);
    const now = new Date();
    const diffMin = Math.floor((now - d) / 60000);
    if (diffMin < 1) return "just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffMin < 1440) return `${Math.floor(diffMin / 60)}h ago`;
    return d.toLocaleDateString();
  };

  return (
    <div className="history-panel">
      <div className="history-header">
        <div className="history-tabs">
          {["History", "Jobs"].map((tab) => (
            <button
              key={tab}
              className={`history-tab${historyTab === tab ? " active" : ""}`}
              onClick={() => setHistoryTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
        <button className="history-close-btn" onClick={onClose} title="Close">✕</button>
      </div>

      <div className="history-search">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          placeholder="Search sessions"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="history-list">
        {historyTab === "History" ? (
          <>
            {filtered.length === 0 && (
              <div style={{ padding: "16px", fontSize: 13, color: "#adb5bd", textAlign: "center" }}>
                No sessions yet
              </div>
            )}
            {filtered.length > 0 && (
              <>
                <div className="history-section-label">Today</div>
                {filtered.map((s) => (
                  <div
                    key={s.id}
                    className={`history-item${currentSessionId === s.id ? " active" : ""}`}
                    onClick={() => setCurrentSessionId(s.id)}
                  >
                    <span className="history-item-icon">💬</span>
                    <div className="history-item-text">
                      <div className="history-item-title">{s.title || "Untitled session"}</div>
                      <div className="history-item-time">• {formatTime(s.timestamp)}</div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </>
        ) : (
          <div style={{ padding: "16px", fontSize: 13, color: "#6c757d" }}>
            Job execution logs appear here after triggering reports.
          </div>
        )}
      </div>

      <div className="history-footer">
        <button className="clear-history-btn">
          🗑 Clear history
        </button>
      </div>
    </div>
  );
}
