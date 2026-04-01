# Agentic AI – Working Capital Billing Operations

A full-stack AI-powered platform for Carlyle's WC billing operations.  
Built with **React** (frontend) + **FastAPI** (backend) + **SQLite** (database) + **Anthropic Claude** (AI agent).

---

## Project Structure

```
wc-billing-app/
├── backend/
│   ├── main.py           ← FastAPI application & REST endpoints
│   ├── agent.py          ← Agentic AI orchestration (Claude + fallback)
│   ├── database.py       ← SQLite connection helper
│   ├── init_db.py        ← One-time Excel → SQLite importer
│   ├── wc_reports.db     ← SQLite database (auto-created)
│   ├── requirements.txt  ← Python dependencies
│   └── .env              ← API keys (never commit this)
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js        ← Root component + routing
│   │   ├── App.css       ← Global styles
│   │   ├── index.js      ← React entry point
│   │   ├── components/
│   │   │   ├── Sidebar.js
│   │   │   ├── ChatPanel.js
│   │   │   ├── MessageBubble.js
│   │   │   └── HistoryPanel.js
│   │   └── pages/
│   │       ├── Dashboard.js
│   │       ├── BotScheduler.js
│   │       └── Settings.js
│   └── package.json
└── README.md
```

---

## Prerequisites

- **Python 3.10+**
- **Node.js 18+** and **npm**
- **VS Code** (recommended)
- An **Anthropic API key** from https://console.anthropic.com

---

## Step-by-Step Setup

### Step 1 – Clone / open the project in VS Code

Open the `wc-billing-app` folder in VS Code.

---

### Step 2 – Backend Setup

Open a terminal in VS Code and run:

```bash
cd backend
python -m venv venv
```

**Activate the virtual environment:**

- Windows:  `venv\Scripts\activate`
- Mac/Linux: `source venv/bin/activate`

**Install dependencies:**

```bash
pip install -r requirements.txt
```

---

### Step 3 – Set your API key

Edit `backend/.env`:

```
ANTHROPIC_API_KEY=sk-ant-your-actual-key-here
```

Then load it in your shell:

- Windows PowerShell: `$env:ANTHROPIC_API_KEY="sk-ant-..."`
- Mac/Linux: `export ANTHROPIC_API_KEY="sk-ant-..."`

---

### Step 4 – Initialize the Database

Place the Excel file in the backend folder, then run:

```bash
python init_db.py --excel WC_Unbill_Report_Schedule_Nonprod_Org_exp_Class.xlsx
```

You should see:
```
✅ Database initialized: 133 records imported from 3 sheets
```

> The `wc_reports.db` file is now created. Skip this step if `wc_reports.db` already exists.

---

### Step 5 – Start the Backend

```bash
uvicorn main:app --reload --port 8000
```

Visit http://localhost:8000 — you should see:
```json
{"status": "WC Billing Operations API running"}
```

API docs available at: http://localhost:8000/docs

---

### Step 6 – Frontend Setup

Open a **new terminal** in VS Code:

```bash
cd frontend
npm install
npm start
```

The app opens at **http://localhost:3000**

---

## Usage

### AI Chat (Main Feature)

The chat interface supports natural language queries:

| What you type | What happens |
|---|---|
| `Generate WC report for Asia Buyout` | Agent looks up GPE/Asia Buyout configs in SQLite, confirms with user, triggers job |
| `Run unbilled WC for GCP Aviation` | Agent finds GCP_Aviation config and prompts confirmation |
| `Show report schedule for ME` | Lists all ME entity report configurations |
| `What is the frequency for Asia Growth?` | Queries DB and returns frequency = Monthly |
| `Show job history` | Displays all triggered jobs for current session |
| `List all fund families for GPE` | Returns all GPE fund families from SQLite |

### Dashboard

View all report configurations, active/inactive counts, and job history.

### Bot Scheduler

Browse and filter all 133 report configurations from the Excel file.

### Settings

Configure your Anthropic API key and view database info.

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/chat` | Send a message to the AI agent |
| GET | `/reports` | List all report configurations |
| GET | `/reports?entity=GPE` | Filter by entity |
| GET | `/reports/entities` | List all entities |
| GET | `/reports/fund-families` | List all fund families |
| GET | `/jobs` | List job history |
| POST | `/jobs/trigger` | Trigger a report job |
| GET | `/dashboard/stats` | Summary statistics |

---

## Architecture

```
User (Browser)
     │
     ▼
React Frontend (port 3000)
     │  HTTP / JSON
     ▼
FastAPI Backend (port 8000)
     │
     ├── agent.py ──► Anthropic Claude API (LLM reasoning)
     │                    │
     │                    ▼
     │             Intent extraction + DB context injection
     │
     └── database.py ──► SQLite (wc_reports.db)
                              ├── wc_reports table (133 rows from Excel)
                              └── job_history table (triggered jobs)
```

**Agentic Flow:**
1. User sends natural language message
2. Agent injects live DB context (fund families, entities) into Claude prompt
3. Claude extracts intent: entity, fund family, period, action
4. Agent executes DB lookup or job trigger based on extracted intent
5. Response + structured data returned to React frontend
6. Frontend renders rich cards, tables, and action buttons

---

## Troubleshooting

| Problem | Solution |
|---|---|
| `ModuleNotFoundError` | Run `pip install -r requirements.txt` in venv |
| CORS error in browser | Ensure backend is on port 8000 and frontend proxy is set |
| AI gives generic responses | Check `ANTHROPIC_API_KEY` is set correctly |
| DB not found | Run `python init_db.py --excel <path>` |
| Port 8000 in use | `uvicorn main:app --port 8001` and update frontend proxy |

---

## Extending the Project

- **Add Proforma report type**: Extend `agent.py` with proforma intent detection
- **Email notifications**: Add `smtplib` and use `dist_list_ops` from DB
- **Real RPA trigger**: Replace the SQLite job insert with your RPA API call in `agent.py → _trigger_report()`
- **Authentication**: Add FastAPI OAuth2 / JWT middleware
- **Phase 2 – Billing rules**: Add a `billing_rules` table and Claude-based recommendations
