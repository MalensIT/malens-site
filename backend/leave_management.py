from datetime import date, datetime, timezone
from contextlib import closing
from typing import Any

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator

from staff_portal import connect, transaction, PLACEHOLDER, USE_POSTGRES, require_role, enforce_same_origin, utc_now_iso

router = APIRouter()

def initialize_leave_tables():
    with closing(connect()) as db:
        with transaction(db):
            if USE_POSTGRES:
                db.execute("ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS leave_category TEXT NOT NULL DEFAULT 'unskilled'")
                db.execute("ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS annual_leave_days INTEGER NOT NULL DEFAULT 7")
                db.execute("""CREATE TABLE IF NOT EXISTS portal_leave_requests (
                    id BIGSERIAL PRIMARY KEY, staff_user_id BIGINT NOT NULL, start_date TEXT NOT NULL,
                    end_date TEXT NOT NULL, days INTEGER NOT NULL, reason TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'pending', requested_at TEXT NOT NULL,
                    reviewed_at TEXT, reviewed_by BIGINT, hr_note TEXT)""")
            else:
                columns = {r["name"] for r in db.execute("PRAGMA table_info(portal_users)").fetchall()}
                if "leave_category" not in columns:
                    db.execute("ALTER TABLE portal_users ADD COLUMN leave_category TEXT NOT NULL DEFAULT 'unskilled'")
                if "annual_leave_days" not in columns:
                    db.execute("ALTER TABLE portal_users ADD COLUMN annual_leave_days INTEGER NOT NULL DEFAULT 7")
                db.execute("""CREATE TABLE IF NOT EXISTS portal_leave_requests (
                    id INTEGER PRIMARY KEY AUTOINCREMENT, staff_user_id INTEGER NOT NULL, start_date TEXT NOT NULL,
                    end_date TEXT NOT NULL, days INTEGER NOT NULL, reason TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'pending', requested_at TEXT NOT NULL,
                    reviewed_at TEXT, reviewed_by INTEGER, hr_note TEXT)""")
            db.execute("CREATE INDEX IF NOT EXISTS idx_leave_staff_dates ON portal_leave_requests (staff_user_id, start_date, end_date)")
            db.execute("CREATE INDEX IF NOT EXISTS idx_leave_status ON portal_leave_requests (status, requested_at)")

class LeaveRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    start_date: str = Field(min_length=10, max_length=10)
    end_date: str = Field(min_length=10, max_length=10)
    reason: str = Field(min_length=5, max_length=1200)
    @field_validator("reason")
    @classmethod
    def clean_reason(cls, value: str) -> str:
        return value.strip()

class Allocation(BaseModel):
    model_config = ConfigDict(extra="forbid")
    category: str
    days: int = Field(ge=0, le=60)

class Review(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: str
    note: str = Field(default="", max_length=1200)

def summary(db, uid: int, year: int):
    staff = db.execute("SELECT leave_category, annual_leave_days FROM portal_users WHERE id = " + PLACEHOLDER + " AND role='staff'", [uid]).fetchone()
    if not staff:
        raise HTTPException(404, "Staff account not found.")
    used = db.execute("SELECT COALESCE(SUM(days),0) AS total FROM portal_leave_requests WHERE staff_user_id=" + PLACEHOLDER + " AND status='approved' AND substr(start_date,1,4)=" + PLACEHOLDER, [uid, str(year)]).fetchone()["total"]
    pending = db.execute("SELECT COALESCE(SUM(days),0) AS total FROM portal_leave_requests WHERE staff_user_id=" + PLACEHOLDER + " AND status='pending' AND substr(start_date,1,4)=" + PLACEHOLDER, [uid, str(year)]).fetchone()["total"]
    allocation = int(staff["annual_leave_days"] or 0)
    return {"year":year,"category":staff["leave_category"],"allocated":allocation,"used":int(used or 0),"available":max(0,allocation-int(used or 0)),"pending_days":int(pending or 0)}

@router.get("/api/staff/leave")
def staff_leave(request: Request, response: Response, year: int | None = None):
    user = require_role(request,"staff"); response.headers["Cache-Control"]="no-store"; yr=year or date.today().year
    with closing(connect()) as db:
        balance=summary(db,user["id"],yr)
        rows=db.execute("SELECT id,start_date,end_date,days,reason,status,requested_at,reviewed_at,hr_note FROM portal_leave_requests WHERE staff_user_id="+PLACEHOLDER+" ORDER BY start_date DESC LIMIT 100",[user["id"]]).fetchall()
    return {"summary":balance,"items":[dict(x) for x in rows]}

@router.post("/api/staff/leave",status_code=201)
def request_leave(data: LeaveRequest, request: Request):
    enforce_same_origin(request); user=require_role(request,"staff")
    try: start=date.fromisoformat(data.start_date); end=date.fromisoformat(data.end_date)
    except ValueError: raise HTTPException(400,"Enter valid leave dates.")
    if start < date.today() or end < start: raise HTTPException(400,"Choose valid future leave dates.")
    if start.year != end.year: raise HTTPException(400,"Submit separate requests for different calendar years.")
    days=(end-start).days+1
    with closing(connect()) as db:
        with transaction(db):
            bal=summary(db,user["id"],start.year)
            if days > bal["available"]: raise HTTPException(400,"Your available leave balance is "+str(bal["available"])+" calendar days.")
            clash=db.execute("SELECT id FROM portal_leave_requests WHERE staff_user_id="+PLACEHOLDER+" AND status IN ('pending','approved') AND start_date <= "+PLACEHOLDER+" AND end_date >= "+PLACEHOLDER+" LIMIT 1",[user["id"],end.isoformat(),start.isoformat()]).fetchone()
            if clash: raise HTTPException(409,"These dates overlap an existing pending or approved leave request.")
            db.execute("INSERT INTO portal_leave_requests (staff_user_id,start_date,end_date,days,reason,status,requested_at) VALUES ("+",".join([PLACEHOLDER]*5)+",'pending',"+PLACEHOLDER+")",[user["id"],start.isoformat(),end.isoformat(),days,data.reason,utc_now_iso()])
    return {"status":"submitted","days":days}

@router.get("/api/hr/leave")
def hr_leave(request: Request,response: Response,year: int | None = None):
    require_role(request,"hr"); response.headers["Cache-Control"]="no-store"; yr=year or date.today().year
    with closing(connect()) as db:
        staff=db.execute("SELECT id,full_name,email,staff_id,leave_category,annual_leave_days FROM portal_users WHERE role='staff' AND is_active=1 ORDER BY full_name").fetchall()
        balances=[{"user_id":s["id"],"full_name":s["full_name"],"email":s["email"],"staff_id":s["staff_id"],**summary(db,s["id"],yr)} for s in staff]
        rows=db.execute("SELECT r.id,r.staff_user_id,u.full_name,u.staff_id,u.email,r.start_date,r.end_date,r.days,r.reason,r.status,r.requested_at,r.hr_note FROM portal_leave_requests r JOIN portal_users u ON u.id=r.staff_user_id WHERE substr(r.start_date,1,4)="+PLACEHOLDER+" ORDER BY CASE WHEN r.status='pending' THEN 0 ELSE 1 END,r.requested_at DESC",[str(yr)]).fetchall()
    items=[dict(x) for x in rows]
    return {"year":yr,"staff":balances,"requests":items,"pending_count":sum(x["status"]=="pending" for x in items)}

@router.post("/api/hr/leave/{uid}/allocation")
def set_allocation(uid: int,data: Allocation,request: Request):
    enforce_same_origin(request); hr=require_role(request,"hr")
    expected={"skilled":14,"unskilled":7}
    if data.category not in ("skilled","unskilled","custom"): raise HTTPException(400,"Choose a valid staff category.")
    if data.category in expected and data.days != expected[data.category]: raise HTTPException(400,"Skilled staff receive 14 days; unskilled staff receive 7 days.")
    with closing(connect()) as db:
        with transaction(db):
            cur=db.execute("UPDATE portal_users SET leave_category="+PLACEHOLDER+",annual_leave_days="+PLACEHOLDER+" WHERE id="+PLACEHOLDER+" AND role='staff'",[data.category,data.days,uid])
            if cur.rowcount != 1: raise HTTPException(404,"Staff account not found.")
            db.execute("INSERT INTO portal_audit_log (actor_user_id,action,target_user_id,details,created_at) VALUES ("+",".join([PLACEHOLDER]*5)+")",[hr["id"],"leave_allocation_updated",uid,data.category+":"+str(data.days),utc_now_iso()])
    return {"status":"updated"}

@router.post("/api/hr/leave/requests/{rid}/review")
def review_leave(rid: int,data: Review,request: Request):
    enforce_same_origin(request); hr=require_role(request,"hr")
    if data.status not in ("approved","declined"): raise HTTPException(400,"Choose approved or declined.")
    with closing(connect()) as db:
        with transaction(db):
            lock=" FOR UPDATE" if USE_POSTGRES else ""
            row=db.execute("SELECT r.*,u.annual_leave_days FROM portal_leave_requests r JOIN portal_users u ON u.id=r.staff_user_id WHERE r.id="+PLACEHOLDER+lock,[rid]).fetchone()
            if not row: raise HTTPException(404,"Leave request not found.")
            if row["status"]!="pending": raise HTTPException(409,"This request has already been reviewed.")
            if data.status=="approved":
                overlap=db.execute("SELECT id FROM portal_leave_requests WHERE staff_user_id="+PLACEHOLDER+" AND id<>"+PLACEHOLDER+" AND status='approved' AND start_date <= "+PLACEHOLDER+" AND end_date >= "+PLACEHOLDER+" LIMIT 1",[row["staff_user_id"],rid,row["end_date"],row["start_date"]]).fetchone()
                used=db.execute("SELECT COALESCE(SUM(days),0) AS total FROM portal_leave_requests WHERE staff_user_id="+PLACEHOLDER+" AND status='approved' AND substr(start_date,1,4)="+PLACEHOLDER,[row["staff_user_id"],row["start_date"][:4]]).fetchone()["total"]
                if overlap: raise HTTPException(409,"This overlaps another approved leave period.")
                if int(used or 0)+int(row["days"])>int(row["annual_leave_days"]): raise HTTPException(400,"Approval would exceed this employee's annual leave allocation.")
            db.execute("UPDATE portal_leave_requests SET status="+PLACEHOLDER+",reviewed_at="+PLACEHOLDER+",reviewed_by="+PLACEHOLDER+",hr_note="+PLACEHOLDER+" WHERE id="+PLACEHOLDER,[data.status,utc_now_iso(),hr["id"],data.note.strip(),rid])
    return {"status":data.status}
