import os
import json
import re
from datetime import datetime
from typing import Optional
from database import get_db_connection

# ─────────────────────────────────────────────
# Agentic AI – WC Billing Operations
# Uses Azure OpenAI (GPT-4o) as the LLM backbone.
# Pattern mirrors Microsoft Semantic Kernel's
# planner / plugin model but runs on FastAPI.
# ─────────────────────────────────────────────

AZURE_OPENAI_API_KEY     = os.getenv("AZURE_OPENAI_API_KEY", "")
AZURE_OPENAI_ENDPOINT    = os.getenv("AZURE_OPENAI_ENDPOINT", "")       # e.g. https://YOUR-RESOURCE.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT  = os.getenv("AZURE_OPENAI_DEPLOYMENT", "gpt-4o")   # your deployment name
AZURE_OPENAI_API_VERSION = os.getenv("AZURE_OPENAI_API_VERSION", "2024-08-01-preview")

SYSTEM_PROMPT = """You are an AI assistant for Carlyle's Working Capital Billing Operations platform.
You help users generate WC (Working Capital) unbilled reports, check schedules, and manage billing workflows.

DATABASE CONTEXT:
The system has three entity types: GPE, GCP, ME
Each entity has multiple Fund Families and Report configurations stored in SQLite.

YOUR CAPABILITIES:
1. Answer questions about report configurations (fund families, entities, frequencies, distribution lists)
2. Help users trigger WC report generation by identifying entity + fund family
3. Show job/run history and status
4. Look up report schedules, file names, and unique IDs
5. Validate user inputs against the database

CONVERSATION STYLE:
- Be concise and professional
- Bold key terms using **text** markdown
- When you identify an entity or fund family, confirm it with the user
- Ask clarifying questions if entity/fund family is ambiguous
- Always confirm before triggering a report

RESPONSE FORMAT:
Return a JSON object with these fields:
{
  "response": "Your natural language response to show the user",
  "action": "one of: lookup_reports | trigger_report | show_jobs | show_stats | clarify | general",
  "extracted": {
    "entity": "GPE|GCP|ME or null",
    "fund_family": "matched fund family name or null",
    "period": "e.g. April 2024 or null",
    "confirmed": true or false
  }
}

Only return valid JSON. No markdown code blocks. No extra text outside the JSON.
"""

class WCBillingAgent:
    def __init__(self):
        self.db_context = self._load_db_context()

    def _load_db_context(self) -> dict:
        """Pre-load key reference data from SQLite for context injection."""
        conn = get_db_connection()
        entities = [r["entity"] for r in conn.execute("SELECT DISTINCT entity FROM wc_reports").fetchall()]
        
        fund_families_by_entity = {}
        for entity in entities:
            rows = conn.execute(
                "SELECT DISTINCT fund_family FROM wc_reports WHERE entity=?", (entity,)
            ).fetchall()
            fund_families_by_entity[entity] = [r["fund_family"] for r in rows if r["fund_family"]]
        
        unique_ids = [r["unique_id"] for r in conn.execute("SELECT DISTINCT unique_id FROM wc_reports").fetchall()]
        conn.close()
        
        return {
            "entities": entities,
            "fund_families_by_entity": fund_families_by_entity,
            "unique_ids": unique_ids
        }

    def _build_context_injection(self, message: str) -> str:
        """Inject relevant DB data into the prompt based on user message."""
        msg_lower = message.lower()
        lines = ["LIVE DATABASE SNAPSHOT:"]
        lines.append(f"Entities available: {', '.join(self.db_context['entities'])}")
        
        for entity, families in self.db_context["fund_families_by_entity"].items():
            if entity.lower() in msg_lower or any(kw in msg_lower for kw in ["all", "report", "generate", "run"]):
                lines.append(f"{entity} Fund Families: {', '.join(set(families))}")
        
        # Search specific fund family in DB
        conn = get_db_connection()
        relevant_rows = []
        for kw in msg_lower.split():
            if len(kw) > 3:
                rows = conn.execute(
                    "SELECT entity, fund_family, unique_id, file_name, frequency, status FROM wc_reports WHERE LOWER(fund_family) LIKE ?",
                    (f"%{kw}%",)
                ).fetchall()
                relevant_rows.extend([dict(r) for r in rows])
        conn.close()
        
        if relevant_rows:
            seen = set()
            unique_rows = []
            for r in relevant_rows:
                key = r["unique_id"]
                if key not in seen:
                    seen.add(key)
                    unique_rows.append(r)
            lines.append(f"\nMatched report configs: {json.dumps(unique_rows[:8], indent=2)}")
        
        return "\n".join(lines)

    async def process_message(self, message: str, session_id: str, history: list) -> dict:
        """Main entry point – calls Azure OpenAI and orchestrates actions."""
        if not AZURE_OPENAI_API_KEY or not AZURE_OPENAI_ENDPOINT:
            return await self._fallback_process(message, session_id)

        try:
            from openai import AzureOpenAI
            client = AzureOpenAI(
                api_key=AZURE_OPENAI_API_KEY,
                azure_endpoint=AZURE_OPENAI_ENDPOINT,
                api_version=AZURE_OPENAI_API_VERSION,
            )
        except ImportError:
            return await self._fallback_process(message, session_id)
        except Exception:
            return await self._fallback_process(message, session_id)

        context = self._build_context_injection(message)

        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        for h in history[-10:]:
            if h.get("role") in ("user", "assistant"):
                messages.append({"role": h["role"], "content": h["content"]})
        messages.append({"role": "user", "content": f"{context}\n\nUser message: {message}"})

        try:
            resp = client.chat.completions.create(
                model=AZURE_OPENAI_DEPLOYMENT,
                messages=messages,
                max_tokens=1000,
                temperature=0.2,
            )
            raw = resp.choices[0].message.content.strip()
            raw = re.sub(r"^```json\s*|^```\s*|\s*```$", "", raw, flags=re.MULTILINE).strip()
            parsed = json.loads(raw)
        except Exception:
            return await self._fallback_process(message, session_id)

        action = parsed.get("action", "general")
        extracted = parsed.get("extracted", {})
        response_text = parsed.get("response", "I'm here to help with WC billing operations.")

        # ── Orchestration layer ──────────────────────────────────────
        data = None

        if action == "lookup_reports":
            data = self._lookup_reports(extracted)

        elif action == "trigger_report" and extracted.get("confirmed"):
            data = self._trigger_report(extracted, session_id)

        elif action == "show_jobs":
            data = self._get_recent_jobs(session_id)

        elif action == "show_stats":
            data = self._get_stats()

        return {"response": response_text, "action": action, "data": data}

    # ── DB helper methods ──────────────────────────────────────────────

    def _lookup_reports(self, extracted: dict) -> dict:
        conn = get_db_connection()
        query = "SELECT * FROM wc_reports WHERE 1=1"
        params = []
        if extracted.get("entity"):
            query += " AND entity = ?"
            params.append(extracted["entity"])
        if extracted.get("fund_family"):
            query += " AND fund_family LIKE ?"
            params.append(f"%{extracted['fund_family']}%")
        rows = conn.execute(query, params).fetchall()
        conn.close()
        return {"reports": [dict(r) for r in rows], "count": len(rows)}

    def _trigger_report(self, extracted: dict, session_id: str) -> dict:
        conn = get_db_connection()
        entity = extracted.get("entity", "")
        fund_family = extracted.get("fund_family", "")
        period = extracted.get("period", datetime.utcnow().strftime("%B %Y"))

        rows = conn.execute(
            "SELECT * FROM wc_reports WHERE entity=? AND fund_family LIKE ?",
            (entity, f"%{fund_family}%")
        ).fetchall()

        now = datetime.utcnow().isoformat()
        triggered = []
        for r in rows:
            file_name = r["file_name"].replace("<MM-DD-YYYY>", datetime.utcnow().strftime("%m-%d-%Y"))
            conn.execute(
                """INSERT INTO job_history (session_id, entity, fund_family, unique_id, period, status, triggered_at, file_path, message)
                   VALUES (?,?,?,?,?,?,?,?,?)""",
                (session_id, entity, fund_family, r["unique_id"], period, "Triggered",
                 now, f"/shared/reports/{entity}/{file_name}",
                 f"WC Report triggered for {fund_family} – {period}")
            )
            triggered.append({"unique_id": r["unique_id"], "file_name": file_name, "status": "Triggered"})

        conn.commit()
        conn.close()
        return {"triggered": triggered, "count": len(triggered), "period": period}

    def _get_recent_jobs(self, session_id: str) -> dict:
        conn = get_db_connection()
        rows = conn.execute(
            "SELECT * FROM job_history WHERE session_id=? ORDER BY triggered_at DESC LIMIT 20",
            (session_id,)
        ).fetchall()
        conn.close()
        return {"jobs": [dict(r) for r in rows]}

    def _get_stats(self) -> dict:
        conn = get_db_connection()
        total = conn.execute("SELECT COUNT(*) as c FROM wc_reports").fetchone()["c"]
        active = conn.execute("SELECT COUNT(*) as c FROM wc_reports WHERE status='Active'").fetchone()["c"]
        by_entity = [dict(r) for r in conn.execute(
            "SELECT entity, COUNT(*) as count FROM wc_reports GROUP BY entity"
        ).fetchall()]
        conn.close()
        return {"total": total, "active": active, "by_entity": by_entity}

    async def _fallback_process(self, message: str, session_id: str) -> dict:
        """Rule-based fallback when Claude API is unavailable."""
        msg = message.lower()
        conn = get_db_connection()
        
        # Detect entity
        entity = None
        if "gpe" in msg:
            entity = "GPE"
        elif "gcp" in msg:
            entity = "GCP"
        elif "me " in msg or msg.startswith("me"):
            entity = "ME"

        # Detect fund family keyword
        fund_family = None
        all_families = conn.execute("SELECT DISTINCT fund_family FROM wc_reports").fetchall()
        for row in all_families:
            ff = row["fund_family"]
            if ff and any(word.lower() in msg for word in ff.split() if len(word) > 3):
                fund_family = ff
                if not entity:
                    ent_row = conn.execute(
                        "SELECT entity FROM wc_reports WHERE fund_family=? LIMIT 1", (ff,)
                    ).fetchone()
                    if ent_row:
                        entity = ent_row["entity"]
                break

        if any(kw in msg for kw in ["run report", "generate report", "create report", "unbilled wc", "run wc"]):
            if entity and fund_family:
                conn.close()
                return {
                    "response": f"I found a match. Do you want to proceed with **{fund_family}** ({entity})?",
                    "action": "clarify",
                    "data": {"entity": entity, "fund_family": fund_family}
                }
            elif entity:
                rows = conn.execute(
                    "SELECT DISTINCT fund_family FROM wc_reports WHERE entity=? LIMIT 10", (entity,)
                ).fetchall()
                families = [r["fund_family"] for r in rows]
                conn.close()
                return {
                    "response": f"Is this for an **Unbilled WC** report or a **Proforma** report?\n\nFor **{entity}**, I have these fund families:\n" + "\n".join(f"• {f}" for f in families),
                    "action": "clarify",
                    "data": {"entity": entity}
                }
            else:
                conn.close()
                return {
                    "response": "Is this for an **Unbilled WC** report or a **Proforma** report?",
                    "action": "clarify",
                    "data": {}
                }

        if any(kw in msg for kw in ["status", "jobs", "history"]):
            rows = conn.execute(
                "SELECT * FROM job_history WHERE session_id=? ORDER BY triggered_at DESC LIMIT 10",
                (session_id,)
            ).fetchall()
            conn.close()
            if rows:
                return {"response": "Here are your recent job runs.", "action": "show_jobs", "data": {"jobs": [dict(r) for r in rows]}}
            return {"response": "No jobs found for this session yet.", "action": "show_jobs", "data": {"jobs": []}}

        if fund_family and entity:
            rows = conn.execute(
                "SELECT * FROM wc_reports WHERE entity=? AND fund_family LIKE ?",
                (entity, f"%{fund_family}%")
            ).fetchall()
            conn.close()
            return {
                "response": f"Let me look up the fund. Do you want to proceed with **{fund_family}**?",
                "action": "lookup_reports",
                "data": {"reports": [dict(r) for r in rows], "entity": entity, "fund_family": fund_family}
            }

        conn.close()
        return {
            "response": "Hello! I'm your **Working Capital Billing Operations** assistant.\n\nI can help you:\n• Generate WC unbilled reports\n• Check report schedules\n• View job history\n\nTry: *\"Generate WC report for Asia Buyout\"*",
            "action": "general",
            "data": None
        }
