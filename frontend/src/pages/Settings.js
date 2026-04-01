import React, { useState } from "react";

const Field = ({ label, hint, children }) => (
  <div style={{ marginBottom: 20 }}>
    <label style={{ fontSize: 13, fontWeight: 600, color: "#495057", display: "block", marginBottom: 6 }}>
      {label}
    </label>
    {children}
    {hint && <div style={{ fontSize: 12, color: "#6c757d", marginTop: 6 }}>{hint}</div>}
  </div>
);

const inputStyle = {
  width: "100%", padding: "9px 12px", border: "1px solid #dee2e6",
  borderRadius: 6, fontSize: 13, outline: "none",
};

export default function Settings() {
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    apiKey: "",
    endpoint: "",
    deployment: "gpt-4o",
    apiVersion: "2024-08-01-preview",
  });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="page-container">
      <div className="page-title">Settings</div>

      <div className="card" style={{ maxWidth: 620 }}>
        <div className="card-header">Azure OpenAI Configuration</div>
        <div className="card-body">
          <Field label="API Key" hint="Azure Portal → your OpenAI resource → Keys and Endpoint → Key 1">
            <input type="password" style={inputStyle} placeholder="Paste your Azure OpenAI Key here"
              value={form.apiKey} onChange={set("apiKey")} />
          </Field>

          <Field label="Endpoint" hint="Example: https://my-company-openai.openai.azure.com/">
            <input type="text" style={inputStyle} placeholder="https://YOUR-RESOURCE.openai.azure.com/"
              value={form.endpoint} onChange={set("endpoint")} />
          </Field>

          <Field label="Deployment Name" hint="The name you gave when you deployed GPT-4o in Azure OpenAI Studio">
            <input type="text" style={inputStyle} placeholder="gpt-4o"
              value={form.deployment} onChange={set("deployment")} />
          </Field>

          <Field label="API Version">
            <select style={{ ...inputStyle, width: "auto" }} value={form.apiVersion} onChange={set("apiVersion")}>
              <option value="2024-08-01-preview">2024-08-01-preview (recommended)</option>
              <option value="2024-05-01-preview">2024-05-01-preview</option>
              <option value="2024-02-01">2024-02-01</option>
            </select>
          </Field>

          <div style={{ background: "#f8f9fa", border: "1px solid #dee2e6", borderRadius: 6, padding: 12, marginBottom: 20, fontSize: 13 }}>
            <strong>💡 Tip:</strong> These values go in <code>backend/.env</code> — the UI fields here are for reference only.
            Edit the file directly in VS Code.
          </div>

          <button className="btn btn-primary" onClick={handleSave}>
            {saved ? "✓ Noted!" : "Save Reference"}
          </button>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 620, marginTop: 16 }}>
        <div className="card-header">Database</div>
        <div className="card-body">
          <div style={{ fontSize: 13, color: "#6c757d", marginBottom: 12 }}>
            SQLite database at <code style={{ background: "#f8f9fa", padding: "2px 6px", borderRadius: 4 }}>backend/wc_reports.db</code>
          </div>
          <div style={{ fontSize: 13, marginBottom: 8 }}>To reload data from Excel, run:</div>
          <pre style={{ background: "#f8f9fa", padding: 12, borderRadius: 6, fontSize: 12, border: "1px solid #dee2e6" }}>
{`cd backend
python init_db.py --excel WC_Unbill_Report_Schedule_Nonprod_Org_exp_Class.xlsx`}
          </pre>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 620, marginTop: 16 }}>
        <div className="card-header">About</div>
        <div className="card-body">
          <table style={{ fontSize: 13, width: "100%", borderCollapse: "collapse" }}>
            {[
              ["Platform", "Agentic AI – WC Billing Operations"],
              ["Frontend", "React 18"],
              ["Backend", "FastAPI + Python"],
              ["AI Provider", "Azure OpenAI (GPT-4o)"],
              ["Database", "SQLite"],
              ["Version", "1.0.0"],
            ].map(([k, v]) => (
              <tr key={k}>
                <td style={{ padding: "6px 0", color: "#6c757d", width: 160 }}>{k}</td>
                <td style={{ padding: "6px 0", color: "#212529" }}>{v}</td>
              </tr>
            ))}
          </table>
        </div>
      </div>
    </div>
  );
}
