import React from "react";

const NAV_ITEMS = [
  { id: "chat", icon: "💬", label: "AI Chat Helper" },
  { id: "dashboard", icon: "📊", label: "Dashboard", arrow: true },
  { id: "scheduler", icon: "🤖", label: "Bot Scheduler" },
  { id: "settings", icon: "⚙️", label: "Settings" },
];

export default function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-top">CARLYLE</div>
        <div className="sidebar-brand-line">
          <span className="sidebar-brand-name">Working Capital</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <div
            key={item.id}
            className={`nav-item${activePage === item.id ? " active" : ""}`}
            onClick={() => setActivePage(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
            {item.arrow && <span className="nav-arrow">›</span>}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="logout-btn">
          <span className="nav-icon">🚪</span>
          <span className="nav-label">Log out</span>
        </div>
      </div>
    </aside>
  );
}
