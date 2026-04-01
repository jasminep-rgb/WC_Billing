import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import ChatPanel from "./components/ChatPanel";
import HistoryPanel from "./components/HistoryPanel";
import Dashboard from "./pages/Dashboard";
import BotScheduler from "./pages/BotScheduler";
import Settings from "./pages/Settings";
import "./App.css";

export default function App() {
  const [activePage, setActivePage] = useState("chat");
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [showHistory, setShowHistory] = useState(true);
  const [historyTab, setHistoryTab] = useState("History");

  const addSession = (session) => {
    setSessions((prev) => {
      const exists = prev.find((s) => s.id === session.id);
      if (exists) return prev.map((s) => (s.id === session.id ? session : s));
      return [session, ...prev];
    });
  };

  return (
    <div className="app-root">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />
      <main className="main-content">
        {activePage === "chat" && (
          <>
            <ChatPanel
              currentSessionId={currentSessionId}
              setCurrentSessionId={setCurrentSessionId}
              addSession={addSession}
              showHistory={showHistory}
              setShowHistory={setShowHistory}
            />
            {showHistory && (
              <HistoryPanel
                sessions={sessions}
                currentSessionId={currentSessionId}
                setCurrentSessionId={setCurrentSessionId}
                historyTab={historyTab}
                setHistoryTab={setHistoryTab}
                onClose={() => setShowHistory(false)}
              />
            )}
          </>
        )}
        {activePage === "dashboard" && <Dashboard />}
        {activePage === "scheduler" && <BotScheduler />}
        {activePage === "settings" && <Settings />}
      </main>
    </div>
  );
}
