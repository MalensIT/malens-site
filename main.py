import hmac
import os
import re
import secrets
import sqlite3
import time
from contextlib import asynccontextmanager, closing
from pathlib import Path
from threading import Lock
from typing import Any, AsyncIterator, Literal

import psycopg
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query, Request, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, field_validator
from psycopg.rows import dict_row

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

DEFAULT_DB_PATH = BASE_DIR / "data" / "contact_submissions.sqlite3"
configured_db_path = Path(os.getenv("CONTACT_DB_PATH", str(DEFAULT_DB_PATH)))
DB_PATH = configured_db_path if configured_db_path.is_absolute() else BASE_DIR / configured_db_path
DATABASE_URL = os.getenv("DATABASE_URL")
USE_POSTGRES = bool(DATABASE_URL)
DB_PLACEHOLDER = "%s" if USE_POSTGRES else "?"
APP_ENV = os.getenv("APP_ENV", "development").lower()
ADMIN_COOKIE_SECURE = os.getenv("ADMIN_COOKIE_SECURE", "false").strip().lower() in {
    "1",
    "true",
    "yes",
    "on",
}
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
ADMIN_SESSION_COOKIE = "malens_admin_session"
ADMIN_SESSION_TTL = 12 * 60 * 60
ADMIN_SESSIONS: dict[str, float] = {}
ADMIN_LOGIN_FAILURES: dict[str, list[float]] = {}
ADMIN_LOGIN_LOCK = Lock()


class ContactSubmission(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=2, max_length=100)
    email: str = Field(max_length=254)
    phone: str = Field(default="", max_length=30)
    area: str = Field(default="", max_length=40)
    service: str = Field(default="", max_length=120)
    message: str = Field(min_length=5, max_length=1500)
    website: str = Field(default="", max_length=120)
    submission_type: Literal["enquiry", "appointment"] = "enquiry"

    @field_validator("name", "email", "phone", "area", "service", "message", "website")
    @classmethod
    def trim_fields(cls, value: str) -> str:
        return value.strip()

    @field_validator("name")
    @classmethod
    def validate_name_header_safety(cls, value: str) -> str:
        if any(ord(character) < 32 for character in value):
            raise ValueError("Name must not contain control characters.")
        return value

    @field_validator("email")
    @classmethod
    def validate_email_address(cls, value: str) -> str:
        if not EMAIL_PATTERN.fullmatch(value):
            raise ValueError("Enter a valid email address.")
        return value


class AdminLogin(BaseModel):
    model_config = ConfigDict(extra="forbid")

    password: str = Field(min_length=1, max_length=256)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    if APP_ENV == "production":
        if not DATABASE_URL:
            raise RuntimeError("DATABASE_URL must be set in production.")
        admin_password = os.getenv("ADMIN_PASSWORD", "")
        if len(admin_password) < 12:
            raise RuntimeError("ADMIN_PASSWORD must contain at least 12 characters in production.")
        if not ADMIN_COOKIE_SECURE:
            raise RuntimeError("ADMIN_COOKIE_SECURE must be enabled in production.")

    if not USE_POSTGRES:
        DB_PATH.parent.mkdir(parents=True, exist_ok=True)

    schema = (
        """
        CREATE TABLE IF NOT EXISTS contact_submissions (
            id BIGSERIAL PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            area TEXT NOT NULL,
            service TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TEXT NOT NULL,
            submission_type TEXT NOT NULL DEFAULT 'enquiry',
            alert_seen INTEGER NOT NULL DEFAULT 1,
            public_reference TEXT
        )
        """
        if USE_POSTGRES
        else """
        CREATE TABLE IF NOT EXISTS contact_submissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            area TEXT NOT NULL,
            service TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TEXT NOT NULL,
            submission_type TEXT NOT NULL DEFAULT 'enquiry',
            alert_seen INTEGER NOT NULL DEFAULT 1,
            public_reference TEXT
        )
        """
    )
    with closing(open_database_connection()) as connection:
        with connection:
            connection.execute(schema)
            if USE_POSTGRES:
                connection.execute(
                    """
                    ALTER TABLE contact_submissions
                    ADD COLUMN IF NOT EXISTS submission_type TEXT NOT NULL DEFAULT 'enquiry'
                    """
                )
                connection.execute(
                    """
                    ALTER TABLE contact_submissions
                    ADD COLUMN IF NOT EXISTS alert_seen INTEGER NOT NULL DEFAULT 1
                    """
                )
                connection.execute(
                    """
                    ALTER TABLE contact_submissions
                    ADD COLUMN IF NOT EXISTS public_reference TEXT
                    """
                )
            else:
                columns = {
                    row["name"]
                    for row in connection.execute("PRAGMA table_info(contact_submissions)").fetchall()
                }
                if "submission_type" not in columns:
                    connection.execute(
                        "ALTER TABLE contact_submissions ADD COLUMN submission_type TEXT NOT NULL DEFAULT 'enquiry'"
                    )
                if "alert_seen" not in columns:
                    connection.execute(
                        "ALTER TABLE contact_submissions ADD COLUMN alert_seen INTEGER NOT NULL DEFAULT 1"
                    )
                if "public_reference" not in columns:
                    connection.execute(
                        "ALTER TABLE contact_submissions ADD COLUMN public_reference TEXT"
                    )
            connection.execute(
                """
                CREATE INDEX IF NOT EXISTS idx_contact_appointment_alerts
                ON contact_submissions (submission_type, alert_seen)
                """
            )
            connection.execute(
                """
                CREATE UNIQUE INDEX IF NOT EXISTS idx_contact_public_reference
                ON contact_submissions (public_reference)
                """
            )
    yield


app = FastAPI(title="Malens Diagnostics", lifespan=lifespan)


def open_database_connection() -> sqlite3.Connection | psycopg.Connection[dict[str, Any]]:
    if DATABASE_URL:
        return psycopg.connect(DATABASE_URL, row_factory=dict_row)

    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    return connection


def store_submission(submission: ContactSubmission) -> str | None:
    from datetime import datetime, timezone

    placeholders = ", ".join([DB_PLACEHOLDER] * 10)
    alert_seen = int(submission.submission_type != "appointment")
    public_reference = (
        f"AP-{secrets.token_hex(8).upper()}"
        if submission.submission_type == "appointment"
        else None
    )
    with closing(open_database_connection()) as connection:
        with connection:
            connection.execute(
                f"""
                INSERT INTO contact_submissions
                    (name, email, phone, area, service, message, created_at, submission_type, alert_seen, public_reference)
                VALUES ({placeholders})
                """,
                (
                    submission.name,
                    submission.email,
                    submission.phone,
                    submission.area,
                    submission.service,
                    submission.message,
                    datetime.now(timezone.utc).isoformat(),
                    submission.submission_type,
                    alert_seen,
                    public_reference,
                ),
            )
    return public_reference


def has_admin_session(request: Request) -> bool:
    token = request.cookies.get(ADMIN_SESSION_COOKIE)
    expires_at = ADMIN_SESSIONS.get(token or "")
    if expires_at is None or expires_at <= time.time():
        if token:
            ADMIN_SESSIONS.pop(token, None)
        return False
    return True


def require_admin(request: Request) -> None:
    if not has_admin_session(request):
        raise HTTPException(status_code=401, detail="Please sign in to view enquiries.")


@app.get("/admin", include_in_schema=False)
def admin_page():
    return FileResponse(BASE_DIR / "static" / "admin.html")


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/contact", status_code=201)
def submit_contact(submission: ContactSubmission) -> dict[str, str]:
    if submission.website:
        raise HTTPException(status_code=400, detail="Submission rejected.")

    public_reference = store_submission(submission)
    if public_reference:
        return {"status": "received", "reference": public_reference}
    return {"status": "received"}


@app.post("/api/admin/login")
def admin_login(credentials: AdminLogin, request: Request, response: Response) -> dict[str, str]:
    admin_password = os.getenv("ADMIN_PASSWORD")
    if not admin_password:
        raise HTTPException(status_code=503, detail="Admin login is not configured.")
    if len(admin_password) < 12:
        raise HTTPException(status_code=503, detail="ADMIN_PASSWORD must contain at least 12 characters.")

    client_ip = request.client.host if request.client else "unknown"
    with ADMIN_LOGIN_LOCK:
        now = time.time()
        attempts = [attempt for attempt in ADMIN_LOGIN_FAILURES.get(client_ip, []) if now - attempt < 900]
        if len(attempts) >= 5:
            raise HTTPException(status_code=429, detail="Too many sign-in attempts. Try again in 15 minutes.")

        if not hmac.compare_digest(credentials.password.encode("utf-8"), admin_password.encode("utf-8")):
            attempts.append(now)
            ADMIN_LOGIN_FAILURES[client_ip] = attempts
            raise HTTPException(status_code=401, detail="Incorrect password.")

        ADMIN_LOGIN_FAILURES.pop(client_ip, None)

    token = secrets.token_urlsafe(32)
    ADMIN_SESSIONS[token] = now + ADMIN_SESSION_TTL
    response.set_cookie(
        ADMIN_SESSION_COOKIE,
        token,
        max_age=ADMIN_SESSION_TTL,
        httponly=True,
        secure=ADMIN_COOKIE_SECURE,
        samesite="strict",
        path="/api/admin",
    )
    return {"status": "authenticated"}


@app.post("/api/admin/logout")
def admin_logout(request: Request, response: Response) -> dict[str, str]:
    token = request.cookies.get(ADMIN_SESSION_COOKIE)
    if token:
        ADMIN_SESSIONS.pop(token, None)
    response.delete_cookie(ADMIN_SESSION_COOKIE, path="/api/admin", httponly=True, samesite="strict")
    return {"status": "logged_out"}


@app.get("/api/admin/session")
def admin_session(request: Request, response: Response) -> dict[str, bool]:
    response.headers["Cache-Control"] = "no-store"
    return {"authenticated": has_admin_session(request)}


@app.get("/api/admin/enquiries")
def list_enquiries(
    request: Request,
    response: Response,
    q: str = Query(default="", max_length=100),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> dict[str, object]:
    require_admin(request)
    response.headers["Cache-Control"] = "no-store"

    search = q.strip()
    where_clause = ""
    search_parameters: list[str] = []
    if search:
        like_operator = "ILIKE" if USE_POSTGRES else "LIKE"
        search_columns = ("name", "email", "phone", "area", "service", "message", "public_reference")
        where_clause = "WHERE " + " OR ".join(
            f"{column} {like_operator} {DB_PLACEHOLDER}" for column in search_columns
        )
        search_pattern = f"%{search}%"
        search_parameters = [search_pattern] * len(search_columns)

    with closing(open_database_connection()) as connection:
        with connection:
            count_row = connection.execute(
                f"SELECT COUNT(*) AS total FROM contact_submissions {where_clause}",
                search_parameters,
            ).fetchone()
            total = count_row["total"]
            rows = connection.execute(
                f"""
                SELECT id, name, email, phone, area, service, message, created_at, submission_type, public_reference
                FROM contact_submissions
                {where_clause}
                ORDER BY created_at DESC, id DESC
                LIMIT {DB_PLACEHOLDER} OFFSET {DB_PLACEHOLDER}
                """,
                [*search_parameters, limit, offset],
            ).fetchall()

    return {"items": [dict(row) for row in rows], "total": total}


@app.get("/api/admin/appointment-alerts")
def appointment_alerts(request: Request, response: Response) -> dict[str, int]:
    require_admin(request)
    response.headers["Cache-Control"] = "no-store"

    with closing(open_database_connection()) as connection:
        with connection:
            row = connection.execute(
                f"""
                SELECT COUNT(*) AS total
                FROM contact_submissions
                WHERE submission_type = {DB_PLACEHOLDER} AND alert_seen = 0
                """,
                ["appointment"],
            ).fetchone()

    return {"count": int(row["total"])}


@app.post("/api/admin/appointment-alerts/seen")
def mark_appointment_alerts_seen(request: Request, response: Response) -> dict[str, int]:
    require_admin(request)
    response.headers["Cache-Control"] = "no-store"

    with closing(open_database_connection()) as connection:
        with connection:
            cursor = connection.execute(
                f"""
                UPDATE contact_submissions
                SET alert_seen = 1
                WHERE submission_type = {DB_PLACEHOLDER} AND alert_seen = 0
                """,
                ["appointment"],
            )

    return {"marked": cursor.rowcount}


app.mount("/", StaticFiles(directory="static", html=True), name="static")