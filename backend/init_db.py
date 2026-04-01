"""
Run this script once to initialize the SQLite database from the Excel file.
Usage: python init_db.py --excel path/to/WC_Unbill_Report_Schedule_Nonprod_Org_exp_Class.xlsx
"""
import sqlite3
import pandas as pd
import argparse
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "wc_reports.db")

def init_db(excel_path: str):
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()

    c.executescript("""
    DROP TABLE IF EXISTS wc_reports;
    DROP TABLE IF EXISTS job_history;

    CREATE TABLE wc_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity TEXT NOT NULL,
      fund_family TEXT,
      gl_bu TEXT,
      pcbu TEXT,
      fund TEXT,
      excluded_fund TEXT,
      project_code TEXT,
      excluded_project_code TEXT,
      project_status TEXT,
      excluded_project_status TEXT,
      expense_class TEXT,
      excluded_expense_class TEXT,
      status TEXT,
      file_name TEXT,
      unique_id TEXT,
      frequency TEXT,
      dist_list_ops TEXT,
      dist_list_fcr TEXT
    );

    CREATE TABLE job_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT,
      entity TEXT,
      fund_family TEXT,
      unique_id TEXT,
      period TEXT,
      status TEXT,
      triggered_at TEXT,
      completed_at TEXT,
      file_path TEXT,
      message TEXT
    );
    """)

    xl = pd.ExcelFile(excel_path)
    total = 0
    for sheet in xl.sheet_names:
        df = pd.read_excel(excel_path, sheet_name=sheet).fillna("")
        for _, row in df.iterrows():
            c.execute("""
            INSERT INTO wc_reports
              (entity,fund_family,gl_bu,pcbu,fund,excluded_fund,project_code,
               excluded_project_code,project_status,excluded_project_status,
               expense_class,excluded_expense_class,status,file_name,unique_id,
               frequency,dist_list_ops,dist_list_fcr)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            """, (
                sheet, str(row["Fund Family"]), str(row["GL BU"]), str(row["PCBU"]),
                str(row["Fund"]), str(row["Excluded Fund"]), str(row["Project Code"]),
                str(row["Excluded Project Code"]), str(row["Project Status"]),
                str(row["Excluded Project Status"]), str(row["Expense Class"]),
                str(row["Excluded Expense Class"]), str(row["Status"]),
                str(row["File Name"]), str(row["Unique ID"]), str(row["Frequency"]),
                str(row["Distribution List - Fund Ops"]),
                str(row["Distribution List - FCR (if different from Ops)"])
            ))
            total += 1

    conn.commit()
    conn.close()
    print(f"✅ Database initialized: {total} records imported from {len(xl.sheet_names)} sheets")
    print(f"   DB path: {DB_PATH}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--excel", required=True, help="Path to Excel file")
    args = parser.parse_args()
    init_db(args.excel)
