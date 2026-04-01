from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import uvicorn
from dotenv import load_dotenv
load_dotenv()  # loads backend/.env automatically

from database import get_db_connection
from agent import WCBillingAgent
import uuid
from datetime import datetime

app = FastAPI(title="WC Billing Operations API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

agent = WCBillingAgent()

class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = None
    conversation_history: Optional[list] = []

class ChatResponse(BaseModel):
    response: str
    session_id: str
    action: Optional[str] = None
    data: Optional[dict] = None

@app.get("/")
def root():
    return {"status": "WC Billing Operations API running"}

@app.post("/chat", response_model=ChatResponse)
async def chat(payload: ChatMessage):
    session_id = payload.session_id or str(uuid.uuid4())
    result = await agent.process_message(
        message=payload.message,
        session_id=session_id,
        history=payload.conversation_history or []
    )
    return ChatResponse(
        response=result["response"],
        session_id=session_id,
        action=result.get("action"),
        data=result.get("data")
    )

@app.get("/reports")
def get_reports(entity: Optional[str] = None, fund_family: Optional[str] = None, status: Optional[str] = None):
    conn = get_db_connection()
    query = "SELECT * FROM wc_reports WHERE 1=1"
    params = []
    if entity:
        query += " AND entity = ?"
        params.append(entity)
    if fund_family:
        query += " AND fund_family LIKE ?"
        params.append(f"%{fund_family}%")
    if status:
        query += " AND status = ?"
        params.append(status)
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.get("/reports/entities")
def get_entities():
    conn = get_db_connection()
    rows = conn.execute("SELECT DISTINCT entity FROM wc_reports ORDER BY entity").fetchall()
    conn.close()
    return [r["entity"] for r in rows]

@app.get("/reports/fund-families")
def get_fund_families(entity: Optional[str] = None):
    conn = get_db_connection()
    if entity:
        rows = conn.execute(
            "SELECT DISTINCT fund_family FROM wc_reports WHERE entity = ? ORDER BY fund_family", (entity,)
        ).fetchall()
    else:
        rows = conn.execute("SELECT DISTINCT fund_family FROM wc_reports ORDER BY fund_family").fetchall()
    conn.close()
    return [r["fund_family"] for r in rows if r["fund_family"]]

@app.get("/jobs")
def get_jobs(session_id: Optional[str] = None):
    conn = get_db_connection()
    if session_id:
        rows = conn.execute(
            "SELECT * FROM job_history WHERE session_id = ? ORDER BY triggered_at DESC", (session_id,)
        ).fetchall()
    else:
        rows = conn.execute("SELECT * FROM job_history ORDER BY triggered_at DESC LIMIT 50").fetchall()
    conn.close()
    return [dict(r) for r in rows]

@app.post("/jobs/trigger")
async def trigger_job(entity: str, fund_family: str, period: str, session_id: str):
    conn = get_db_connection()
    reports = conn.execute(
        "SELECT * FROM wc_reports WHERE entity = ? AND fund_family LIKE ?",
        (entity, f"%{fund_family}%")
    ).fetchall()
    
    if not reports:
        raise HTTPException(status_code=404, detail="No report configuration found")
    
    job_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat()
    
    for r in reports:
        file_name = r["file_name"].replace("<MM-DD-YYYY>", datetime.utcnow().strftime("%m-%d-%Y"))
        conn.execute(
            """INSERT INTO job_history (session_id, entity, fund_family, unique_id, period, status, triggered_at, file_path, message)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (session_id, entity, fund_family, r["unique_id"], period, "Triggered", now,
             f"/reports/{entity}/{file_name}", f"WC Report triggered for {fund_family}")
        )
    conn.commit()
    conn.close()
    
    return {"job_id": job_id, "status": "Triggered", "reports_count": len(reports)}

@app.get("/dashboard/stats")
def dashboard_stats():
    conn = get_db_connection()
    total = conn.execute("SELECT COUNT(*) as c FROM wc_reports").fetchone()["c"]
    active = conn.execute("SELECT COUNT(*) as c FROM wc_reports WHERE status = 'Active'").fetchone()["c"]
    inactive = conn.execute("SELECT COUNT(*) as c FROM wc_reports WHERE status = 'Inactive'").fetchone()["c"]
    by_entity = conn.execute(
        "SELECT entity, COUNT(*) as count FROM wc_reports GROUP BY entity"
    ).fetchall()
    jobs_today = conn.execute(
        "SELECT COUNT(*) as c FROM job_history WHERE date(triggered_at) = date('now')"
    ).fetchone()["c"]
    conn.close()
    return {
        "total_reports": total,
        "active": active,
        "inactive": inactive,
        "by_entity": [dict(r) for r in by_entity],
        "jobs_today": jobs_today
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
