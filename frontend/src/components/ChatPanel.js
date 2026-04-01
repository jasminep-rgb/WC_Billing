import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";
import MessageBubble from "./MessageBubble";

const INITIAL_MSG = {
  id: "init",
  role: "bot",
  text: "Hello! I'm your **Working Capital Billing Operations** assistant powered by AI.\n\nI can help you:\n• Generate WC unbilled reports\n• Check report schedules and configurations\n• View job history and execution status\n\nTry: *\"Generate Working Capital reports for Asia Buyout\"*",
  timestamp: new Date(),
};

export default function ChatPanel({
  currentSessionId,
  setCurrentSessionId,
  addSession,
  showHistory,
  setShowHistory,
}) {
  const [messages, setMessages] = useState([INITIAL_MSG]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [queryCount, setQueryCount] = useState(0);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const sessionId = currentSessionId || uuidv4();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const buildHistory = () =>
    messages
      .filter((m) => m.id !== "init")
      .map((m) => ({ role: m.role === "bot" ? "assistant" : "user", content: m.text }));

  const sendMessage = async (text) => {
    if (!text.trim() || loading) return;
    const userMsg = { id: uuidv4(), role: "user", text: text.trim(), timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setQueryCount((c) => c + 1);

    if (!currentSessionId) {
      setCurrentSessionId(sessionId);
      addSession({ id: sessionId, title: text.trim().slice(0, 40), timestamp: new Date() });
    }

    try {
      const res = await axios.post("/chat", {
        message: text.trim(),
        session_id: sessionId,
        conversation_history: buildHistory(),
      });
      const botMsg = {
        id: uuidv4(),
        role: "bot",
        text: res.data.response,
        action: res.data.action,
        data: res.data.data,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: uuidv4(),
          role: "bot",
          text: "⚠️ Unable to reach the server. Please ensure the FastAPI backend is running on port 8000.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleQuickAction = (text) => {
    setInput(text);
    inputRef.current?.focus();
  };

  return (
    <div className="chat-panel">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-left">
          <div className="chat-bot-icon">✦</div>
          <div>
            <div className="chat-header-title">Working Capital Billing Operations</div>
            <div className="chat-header-sub">AI Powered Automation</div>
          </div>
        </div>
        <div className="chat-header-right">
          <span className="query-count">{queryCount} {queryCount === 1 ? "query" : "queries"}</span>
          <button className="icon-btn" title="User profile">👤</button>
        </div>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        <div className="chat-hint">Ask questions in plain English</div>
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            sessionId={sessionId}
            onAction={sendMessage}
          />
        ))}
        {loading && (
          <div className="message-row bot">
            <div className="message-avatar">✦</div>
            <div className="message-bubble">
              <div className="typing-indicator">
                <span className="typing-dot" />
                <span className="typing-dot" />
                <span className="typing-dot" />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="chat-input-area">
        <div className="chat-input-row">
          <button className="attach-btn" title="Attach file">📎</button>
          <textarea
            ref={inputRef}
            className="chat-input"
            placeholder="Ask about reports, schedules, or billing..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
          />
          <button
            className="send-btn"
            disabled={!input.trim() || loading}
            onClick={() => sendMessage(input)}
            title="Send"
          >
            ▲
          </button>
        </div>
      </div>
    </div>
  );
}
