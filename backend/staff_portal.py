import hashlib
import hmac
import os
import re
import smtplib
import secrets
import sqlite3
import time
from contextlib import closing, contextmanager
from email.message import EmailMessage
from pathlib import Path
from urllib.parse import urlsplit
from typing import Any

import psycopg
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator
from psycopg.rows import dict_row

BASE_DIR = Path(__file__).resolve().parent.parent
DATABASE_URL = os.getenv("DATABASE_URL")
USE_POSTGRES = bool(DATABASE_URL)
PLACEHOLDER = "%s" if USE_POSTGRES else "?"
DB_PATH = Path(os.getenv("CONTACT_DB_PATH", str(BASE_DIR / "data" / "contact_submissions.sqlite3")))
if not DB_PATH.is_absolute():
    DB_PATH = BASE_DIR / DB_PATH
COOKIE_SECURE = (
    os.getenv("ADMIN_COOKIE_SECURE", "false").strip().lower() in {"1", "true", "yes", "on"}
    or os.getenv("VERCEL_ENV", "").lower() in {"preview", "production"}
)
SESSION_TTL = 12 * 60 * 60
HR_COOKIE = "malens_hr_session"
STAFF_COOKIE = "malens_staff_session"

router = APIRouter()


class LoginInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=1, max_length=256)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


@contextmanager
def transaction(connection):
    """Commit/rollback a transaction without closing the shared connection."""
    if USE_POSTGRES:
        with connection.transaction():
            yield
    else:
        # sqlite connection context commits/rolls back but leaves it open.
        with connection:
            yield


def connect():
    if USE_POSTGRES:
        # Explicit transaction blocks below must commit independently; otherwise
        # psycopg's implicit outer transaction can roll back the saved session
        # when the connection closes after login.
        return psycopg.connect(DATABASE_URL, row_factory=dict_row, autocommit=True)
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    return connection


def password_hash(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=64)
    return "scrypt$16384$8$1$" + salt.hex() + "$" + derived.hex()


def verify_password(password: str, encoded: str) -> bool:
    try:
        algorithm, n, r, p, salt_hex, expected_hex = encoded.split("$")
        if algorithm != "scrypt":
            return False
        actual = hashlib.scrypt(
            password.encode("utf-8"),
            salt=bytes.fromhex(salt_hex),
            n=int(n), r=int(r), p=int(p), dklen=len(bytes.fromhex(expected_hex)),
        )
        return hmac.compare_digest(actual.hex(), expected_hex)
    except (ValueError, TypeError):
        return False


def initialize_staff_portal() -> None:
    if not USE_POSTGRES:
        DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    id_column = "BIGSERIAL PRIMARY KEY" if USE_POSTGRES else "INTEGER PRIMARY KEY AUTOINCREMENT"
    attendance_id_column = "BIGSERIAL PRIMARY KEY" if USE_POSTGRES else "INTEGER PRIMARY KEY AUTOINCREMENT"
    statements = [
        f"""CREATE TABLE IF NOT EXISTS portal_users (
            id {id_column},
            email TEXT NOT NULL UNIQUE,
            full_name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK (role IN ('hr', 'staff')),
            is_active INTEGER NOT NULL DEFAULT 1,
            staff_id TEXT,
            department TEXT,
            created_at TEXT NOT NULL,
            last_login_at TEXT
        )""",
        """CREATE TABLE IF NOT EXISTS portal_sessions (
            token_hash TEXT PRIMARY KEY, user_id BIGINT NOT NULL, role TEXT NOT NULL,
            expires_at DOUBLE PRECISION NOT NULL
        )""",
        """CREATE INDEX IF NOT EXISTS idx_portal_sessions_expiry ON portal_sessions (expires_at)""",
        """CREATE TABLE IF NOT EXISTS portal_login_attempts (
            client_key TEXT PRIMARY KEY, window_started_at DOUBLE PRECISION NOT NULL,
            failed_attempts INTEGER NOT NULL
        )""",
        """CREATE TABLE IF NOT EXISTS portal_invitations (
            id BIGSERIAL PRIMARY KEY, email TEXT NOT NULL, full_name TEXT NOT NULL,
            staff_id TEXT, department TEXT, token_hash TEXT NOT NULL UNIQUE,
            expires_at DOUBLE PRECISION NOT NULL, created_at TEXT NOT NULL,
            used_at TEXT, revoked_at TEXT, leave_category TEXT NOT NULL DEFAULT 'unskilled'
        )""",
        """CREATE TABLE IF NOT EXISTS portal_audit_log (
            id BIGSERIAL PRIMARY KEY, actor_user_id BIGINT, action TEXT NOT NULL,
            target_user_id BIGINT, details TEXT NOT NULL, created_at TEXT NOT NULL
        )""",
        """CREATE TABLE IF NOT EXISTS portal_account_requests (
            id BIGSERIAL PRIMARY KEY, email TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
            requested_at TEXT NOT NULL, reviewed_at TEXT, reviewed_by BIGINT
        )""",
    ]
    if not USE_POSTGRES:
        statements[4] = """CREATE TABLE IF NOT EXISTS portal_invitations (
            id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, full_name TEXT NOT NULL,
            staff_id TEXT, department TEXT, token_hash TEXT NOT NULL UNIQUE,
            expires_at DOUBLE PRECISION NOT NULL, created_at TEXT NOT NULL, used_at TEXT, revoked_at TEXT,
            leave_category TEXT NOT NULL DEFAULT 'unskilled'
        )"""
        statements[5] = """CREATE TABLE IF NOT EXISTS portal_audit_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT, actor_user_id INTEGER, action TEXT NOT NULL,
            target_user_id INTEGER, details TEXT NOT NULL, created_at TEXT NOT NULL
        )"""
        statements.append("""CREATE TABLE IF NOT EXISTS portal_account_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
            requested_at TEXT NOT NULL, reviewed_at TEXT, reviewed_by INTEGER
        )""")
    with closing(connect()) as connection:
        with transaction(connection):
            for statement in statements:
                connection.execute(statement)
            if USE_POSTGRES:
                connection.execute("ALTER TABLE portal_invitations ADD COLUMN IF NOT EXISTS leave_category TEXT NOT NULL DEFAULT 'unskilled'")
            else:
                invitation_columns = {row["name"] for row in connection.execute("PRAGMA table_info(portal_invitations)").fetchall()}
                if "leave_category" not in invitation_columns:
                    connection.execute("ALTER TABLE portal_invitations ADD COLUMN leave_category TEXT NOT NULL DEFAULT 'unskilled'")
            connection.execute(f"""CREATE TABLE IF NOT EXISTS portal_attendance (
                id {attendance_id_column},
                user_id BIGINT NOT NULL,
                branch TEXT NOT NULL,
                clock_in_at TEXT NOT NULL,
                clock_out_at TEXT,
                status TEXT NOT NULL DEFAULT 'present',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )""")
            connection.execute("CREATE INDEX IF NOT EXISTS idx_portal_attendance_user_date ON portal_attendance (user_id, clock_in_at)")
            connection.execute("CREATE INDEX IF NOT EXISTS idx_portal_attendance_branch_date ON portal_attendance (branch, clock_in_at)")
            message_id_column = "BIGSERIAL PRIMARY KEY" if USE_POSTGRES else "INTEGER PRIMARY KEY AUTOINCREMENT"
            connection.execute("""CREATE TABLE IF NOT EXISTS portal_message_threads (
                id BIGSERIAL PRIMARY KEY, staff_user_id BIGINT NOT NULL UNIQUE,
                status TEXT NOT NULL DEFAULT 'open', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
            )""" if USE_POSTGRES else """CREATE TABLE IF NOT EXISTS portal_message_threads (
                id INTEGER PRIMARY KEY AUTOINCREMENT, staff_user_id INTEGER NOT NULL UNIQUE,
                status TEXT NOT NULL DEFAULT 'open', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
            )""")
            connection.execute(f"""CREATE TABLE IF NOT EXISTS portal_messages (
                id {message_id_column}, thread_id BIGINT NOT NULL, sender_user_id BIGINT NOT NULL,
                sender_role TEXT NOT NULL CHECK (sender_role IN ('staff', 'hr')),
                body TEXT NOT NULL, created_at TEXT NOT NULL, read_at TEXT
            )""")
            connection.execute("CREATE INDEX IF NOT EXISTS idx_portal_messages_thread_date ON portal_messages (thread_id, created_at)")
            connection.execute("CREATE INDEX IF NOT EXISTS idx_portal_messages_unread ON portal_messages (sender_role, read_at)")
            hr_email = os.getenv("HR_EMAIL", "malensmedia@gmail.com").strip().lower()
            hr_password = os.getenv("HR_PASSWORD", "")
            if hr_password:
                existing = connection.execute(
                    f"SELECT id FROM portal_users WHERE email = {PLACEHOLDER}", [hr_email]
                ).fetchone()
                if existing is None:
                    from datetime import datetime, timezone
                    connection.execute(
                        f"""INSERT INTO portal_users
                        (email, full_name, password_hash, role, is_active, created_at)
                        VALUES ({PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, 'hr', 1, {PLACEHOLDER})""",
                        [hr_email, "Malens HR Administrator", password_hash(hr_password),
                         datetime.now(timezone.utc).isoformat()],
                    )


def session_user(request: Request, role: str) -> dict[str, Any] | None:
    cookie = HR_COOKIE if role == "hr" else STAFF_COOKIE
    token = request.cookies.get(cookie)
    if not token:
        return None
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    with closing(connect()) as connection:
        row = connection.execute(
            f"""SELECT u.id, u.email, u.full_name, u.role, u.staff_id, u.department
            FROM portal_sessions s JOIN portal_users u ON u.id = s.user_id
            WHERE s.token_hash = {PLACEHOLDER} AND s.role = {PLACEHOLDER}
            AND s.expires_at > {PLACEHOLDER} AND u.is_active = 1""",
            [token_hash, role, time.time()],
        ).fetchone()
    return dict(row) if row else None


def enforce_same_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    if origin:
        origin_host = urlsplit(origin).netloc.lower()
        request_host = request.headers.get("host", "").lower()
        if not origin_host or origin_host != request_host:
            raise HTTPException(status_code=403, detail="Cross-origin request rejected.")
    elif request.headers.get("sec-fetch-site", "").lower() == "cross-site":
        raise HTTPException(status_code=403, detail="Cross-origin request rejected.")


def login_for_role(data: LoginInput, role: str, request: Request, response: Response) -> dict[str, str]:
    enforce_same_origin(request)
    client_ip = request.client.host if request.client else "unknown"
    client_key = hashlib.sha256((role + ":" + client_ip).encode()).hexdigest()
    now = time.time()
    with closing(connect()) as connection:
        with transaction(connection):
            connection.execute(
                f"DELETE FROM portal_login_attempts WHERE window_started_at < {PLACEHOLDER}",
                [now - 900],
            )
            connection.execute(
                f"""INSERT INTO portal_login_attempts (client_key, window_started_at, failed_attempts)
                VALUES ({PLACEHOLDER}, {PLACEHOLDER}, 0) ON CONFLICT (client_key) DO NOTHING""",
                [client_key, now],
            )
            attempts = connection.execute(
                f"SELECT window_started_at, failed_attempts FROM portal_login_attempts WHERE client_key = {PLACEHOLDER}",
                [client_key],
            ).fetchone()
            failed = int(attempts["failed_attempts"])
            if now - float(attempts["window_started_at"]) >= 900:
                failed = 0
                connection.execute(
                    f"UPDATE portal_login_attempts SET window_started_at = {PLACEHOLDER}, failed_attempts = 0 WHERE client_key = {PLACEHOLDER}",
                    [now, client_key],
                )
            if failed >= 5:
                raise HTTPException(status_code=429, detail="Too many sign-in attempts. Try again in 15 minutes.")
        row = connection.execute(
            f"""SELECT id, password_hash, is_active FROM portal_users
            WHERE email = {PLACEHOLDER} AND role = {PLACEHOLDER}""",
            [data.email, role],
        ).fetchone()
        if not row or not row["is_active"] or not verify_password(data.password, row["password_hash"]):
            with transaction(connection):
                connection.execute(
                    f"UPDATE portal_login_attempts SET failed_attempts = {PLACEHOLDER} WHERE client_key = {PLACEHOLDER}",
                    [failed + 1, client_key],
                )
            raise HTTPException(status_code=401, detail="Email or password is incorrect.")
        with transaction(connection):
            connection.execute(
                f"DELETE FROM portal_login_attempts WHERE client_key = {PLACEHOLDER}", [client_key]
            )
        token = secrets.token_urlsafe(40)
        token_hash = hashlib.sha256(token.encode()).hexdigest()
        now = time.time()
        from datetime import datetime, timezone
        with transaction(connection):
            connection.execute(f"DELETE FROM portal_sessions WHERE expires_at <= {PLACEHOLDER}", [now])
            connection.execute(
                f"""INSERT INTO portal_sessions (token_hash, user_id, role, expires_at)
                VALUES ({PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER})""",
                [token_hash, row["id"], role, now + SESSION_TTL],
            )
            connection.execute(
                f"UPDATE portal_users SET last_login_at = {PLACEHOLDER} WHERE id = {PLACEHOLDER}",
                [datetime.now(timezone.utc).isoformat(), row["id"]],
            )
    cookie = HR_COOKIE if role == "hr" else STAFF_COOKIE
    response.set_cookie(cookie, token, httponly=True, secure=COOKIE_SECURE,
                        samesite="strict", path=f"/api/{role}")
    response.headers["Cache-Control"] = "no-store"
    return {"status": "authenticated"}


def logout_for_role(request: Request, response: Response, role: str) -> dict[str, str]:
    enforce_same_origin(request)
    cookie = HR_COOKIE if role == "hr" else STAFF_COOKIE
    token = request.cookies.get(cookie)
    if token:
        token_hash = hashlib.sha256(token.encode()).hexdigest()
        with closing(connect()) as connection:
            with transaction(connection):
                connection.execute(
                    f"DELETE FROM portal_sessions WHERE token_hash = {PLACEHOLDER} AND role = {PLACEHOLDER}",
                    [token_hash, role],
                )
    response.delete_cookie(cookie, path=f"/api/{role}", httponly=True, samesite="strict", secure=COOKIE_SECURE)
    response.headers["Cache-Control"] = "no-store"
    return {"status": "logged_out"}


@router.post("/api/hr/login")
def hr_login(data: LoginInput, request: Request, response: Response):
    try:
        return login_for_role(data, "hr", request, response)
    except HTTPException:
        raise
    except Exception as exc:
        # Emit a compact diagnostic marker so preview logs expose the failure class.
        diagnostic = str(exc).replace(DATABASE_URL or "", "[database-url-redacted]") if DATABASE_URL else str(exc)
        print(f"HR_LOGIN_DIAGNOSTIC exception_type={type(exc).__name__} sqlstate={getattr(exc, 'sqlstate', None)} message={diagnostic[:500]}")
        raise


@router.get("/api/hr/session")
def hr_session(request: Request, response: Response):
    response.headers["Cache-Control"] = "no-store"
    user = session_user(request, "hr")
    return {"authenticated": bool(user), "user": user}


@router.post("/api/hr/logout")
def hr_logout(request: Request, response: Response):
    return logout_for_role(request, response, "hr")


@router.post("/api/staff/login")
def staff_login(data: LoginInput, request: Request, response: Response):
    return login_for_role(data, "staff", request, response)


@router.get("/api/staff/session")
def staff_session(request: Request, response: Response):
    response.headers["Cache-Control"] = "no-store"
    user = session_user(request, "staff")
    return {"authenticated": bool(user), "user": user}


@router.post("/api/staff/logout")
def staff_logout(request: Request, response: Response):
    return logout_for_role(request, response, "staff")


class InviteStaffInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: str = Field(min_length=5, max_length=254)
    full_name: str = Field(min_length=2, max_length=120)
    staff_id: str = Field(default="", max_length=40)
    department: str = Field(default="", max_length=80)
    leave_category: str

    @field_validator("leave_category")
    @classmethod
    def validate_leave_category(cls, value: str) -> str:
        if value not in {"skilled", "unskilled"}:
            raise ValueError("Choose Skilled or Unskilled.")
        return value

    @field_validator("email")
    @classmethod
    def normalize_invite_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", normalized):
            raise ValueError("Enter a valid email address.")
        return normalized

    @field_validator("full_name", "staff_id", "department")
    @classmethod
    def trim_invite_fields(cls, value: str) -> str:
        return value.strip()


class ActivateStaffInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    token: str = Field(min_length=32, max_length=200)
    password: str = Field(min_length=12, max_length=256)


def send_staff_invitation(email: str, full_name: str, invite_url: str) -> None:
    host = os.getenv("SMTP_HOST", "")
    port = int(os.getenv("SMTP_PORT", "587"))
    username = os.getenv("SMTP_USERNAME", "")
    password = os.getenv("SMTP_PASSWORD", "")
    sender = os.getenv("SMTP_FROM_EMAIL", username)
    if not all((host, username, password, sender)):
        raise RuntimeError("Invitation email is not configured.")
    message = EmailMessage()
    message["Subject"] = "Your Malens Staff Portal invitation"
    message["From"] = sender
    message["To"] = email
    message.set_content(
        f"Hello {full_name},\n\n"
        "You have been invited to activate your Malens Staff Portal account. "
        "Use the secure, single-use link below within 48 hours:\n\n"
        f"{invite_url}\n\n"
        "If you were not expecting this invitation, please contact Malens HR."
    )
    if port == 465:
        with smtplib.SMTP_SSL(host, port, timeout=20) as server:
            server.login(username, password)
            server.send_message(message)
    else:
        with smtplib.SMTP(host, port, timeout=20) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(username, password)
            server.send_message(message)


def require_role(request: Request, role: str) -> dict[str, Any]:
    """Require an active authenticated portal session for the requested role."""
    user = session_user(request, role)
    if user is None:
        raise HTTPException(status_code=401, detail="Please sign in to continue.")
    return user



@router.get("/api/hr/invitations")
def list_staff_invitations(request: Request, response: Response):
    require_role(request, "hr")
    response.headers["Cache-Control"] = "no-store"
    with closing(connect()) as connection:
        rows = connection.execute(
            """SELECT id, email, full_name, staff_id, department, created_at, expires_at, used_at, revoked_at
            FROM portal_invitations ORDER BY created_at DESC LIMIT 100"""
        ).fetchall()
    return {"items": [dict(row) for row in rows]}


@router.post("/api/hr/invitations", status_code=201)
def create_staff_invitation(data: InviteStaffInput, request: Request):
    enforce_same_origin(request)
    hr_user = require_role(request, "hr")
    now = time.time()
    from datetime import datetime, timezone
    with closing(connect()) as connection:
        existing = connection.execute(
            f"SELECT id FROM portal_users WHERE email = {PLACEHOLDER}", [data.email]
        ).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An account already exists for this email address.")
        pending = connection.execute(
            f"""SELECT id FROM portal_invitations WHERE email = {PLACEHOLDER}
            AND used_at IS NULL AND revoked_at IS NULL AND expires_at > {PLACEHOLDER}""",
            [data.email, now],
        ).fetchone()
        if pending:
            raise HTTPException(status_code=409, detail="An active invitation already exists for this email.")
        raw_token = secrets.token_urlsafe(36)
        token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
        created_at = datetime.now(timezone.utc).isoformat()
        expires_at = now + 48 * 60 * 60
        with transaction(connection):
            connection.execute(
                f"""INSERT INTO portal_invitations
                (email, full_name, staff_id, department, token_hash, expires_at, created_at, leave_category)
                VALUES ({PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER},
                {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER})""",
                [data.email, data.full_name, data.staff_id, data.department, token_hash, expires_at, created_at, data.leave_category],
            )
            connection.execute(
                f"""INSERT INTO portal_audit_log (actor_user_id, action, details, created_at)
                VALUES ({PLACEHOLDER}, 'staff_invitation_created', {PLACEHOLDER}, {PLACEHOLDER})""",
                [hr_user["id"], data.email, created_at],
            )
    base_url = os.getenv("PORTAL_BASE_URL", "").strip().rstrip("/")
    if not base_url and os.getenv("VERCEL_URL"):
        base_url = "https://" + os.getenv("VERCEL_URL", "").strip()
    if not base_url:
        base_url = "https://malens-site.vercel.app"
    invite_url = base_url + "/staff/activate?token=" + raw_token
    try:
        send_staff_invitation(data.email, data.full_name, invite_url)
    except Exception:
        with closing(connect()) as connection:
            with transaction(connection):
                connection.execute(
                    f"UPDATE portal_invitations SET revoked_at = {PLACEHOLDER} WHERE token_hash = {PLACEHOLDER}",
                    [datetime.now(timezone.utc).isoformat(), token_hash],
                )
        raise HTTPException(status_code=503, detail="The invitation could not be emailed. Check the email configuration and try again.")
    return {"status": "invitation_sent", "email": data.email, "expires_in_hours": 48}


@router.get("/api/staff/activate/validate")
def validate_staff_invitation(token: str):
    if len(token) < 32 or len(token) > 200:
        return {"valid": False}
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    with closing(connect()) as connection:
        row = connection.execute(
            f"""SELECT email, full_name FROM portal_invitations
            WHERE token_hash = {PLACEHOLDER} AND used_at IS NULL AND revoked_at IS NULL
            AND expires_at > {PLACEHOLDER}""",
            [token_hash, time.time()],
        ).fetchone()
    if not row:
        return {"valid": False}
    return {"valid": True, "email": row["email"], "full_name": row["full_name"]}


@router.post("/api/staff/activate")
def activate_staff_account(data: ActivateStaffInput, request: Request):
    enforce_same_origin(request)
    token_hash = hashlib.sha256(data.token.encode()).hexdigest()
    now = time.time()
    from datetime import datetime, timezone
    timestamp = datetime.now(timezone.utc).isoformat()
    lock = " FOR UPDATE" if USE_POSTGRES else ""
    with closing(connect()) as connection:
        with transaction(connection):
            invitation = connection.execute(
                f"""SELECT id, email, full_name, staff_id, department, leave_category FROM portal_invitations
                WHERE token_hash = {PLACEHOLDER} AND used_at IS NULL AND revoked_at IS NULL
                AND expires_at > {PLACEHOLDER}{lock}""",
                [token_hash, now],
            ).fetchone()
            if not invitation:
                raise HTTPException(status_code=400, detail="This invitation is invalid, expired, or already used.")
            connection.execute(
                f"""INSERT INTO portal_users
                (email, full_name, password_hash, role, is_active, staff_id, department, created_at, leave_category, annual_leave_days)
                VALUES ({PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, 'staff', 1, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER})""",
                [invitation["email"], invitation["full_name"], password_hash(data.password),
                 invitation["staff_id"], invitation["department"], timestamp, invitation["leave_category"],
                 14 if invitation["leave_category"] == "skilled" else 7],
            )
            updated = connection.execute(
                f"UPDATE portal_invitations SET used_at = {PLACEHOLDER} WHERE id = {PLACEHOLDER} AND used_at IS NULL",
                [timestamp, invitation["id"]],
            )
            if updated.rowcount != 1:
                raise HTTPException(status_code=409, detail="This invitation has already been used.")
            connection.execute(
                f"""INSERT INTO portal_audit_log (action, details, created_at)
                VALUES ('staff_account_activated', {PLACEHOLDER}, {PLACEHOLDER})""",
                [invitation["email"], timestamp],
            )
    return {"status": "activated"}


class StaffStatusInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    is_active: bool


@router.get("/api/hr/staff")
def list_portal_staff(request: Request, response: Response):
    require_role(request, "hr")
    response.headers["Cache-Control"] = "no-store"
    with closing(connect()) as connection:
        rows = connection.execute(
            """SELECT id, email, full_name, staff_id, department, is_active, created_at, last_login_at
            FROM portal_users WHERE role = 'staff' ORDER BY full_name ASC"""
        ).fetchall()
    return {"items": [dict(row) for row in rows]}


@router.post("/api/hr/staff/{staff_user_id}/status")
def update_portal_staff_status(staff_user_id: int, data: StaffStatusInput, request: Request):
    enforce_same_origin(request)
    hr_user = require_role(request, "hr")
    from datetime import datetime, timezone
    timestamp = datetime.now(timezone.utc).isoformat()
    with closing(connect()) as connection:
        with transaction(connection):
            target = connection.execute(
                f"SELECT id, email, is_active FROM portal_users WHERE id = {PLACEHOLDER} AND role = 'staff'",
                [staff_user_id],
            ).fetchone()
            if not target:
                raise HTTPException(status_code=404, detail="Staff account not found.")
            connection.execute(
                f"UPDATE portal_users SET is_active = {PLACEHOLDER} WHERE id = {PLACEHOLDER} AND role = 'staff'",
                [1 if data.is_active else 0, staff_user_id],
            )
            if not data.is_active:
                connection.execute(
                    f"DELETE FROM portal_sessions WHERE user_id = {PLACEHOLDER} AND role = 'staff'",
                    [staff_user_id],
                )
            connection.execute(
                f"""INSERT INTO portal_audit_log (actor_user_id, action, target_user_id, details, created_at)
                VALUES ({PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER})""",
                [hr_user["id"], "staff_account_activated" if data.is_active else "staff_account_deactivated",
                 staff_user_id, target["email"], timestamp],
            )
    return {"status": "updated", "is_active": data.is_active}


class AccountRequestInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: str = Field(min_length=5, max_length=254)

    @field_validator("email")
    @classmethod
    def validate_request_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", normalized):
            raise ValueError("Enter a valid email address.")
        return normalized


class AccountRequestReviewInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    decision: str
    full_name: str = Field(default="", max_length=120)
    staff_id: str = Field(default="", max_length=40)
    department: str = Field(default="", max_length=80)
    leave_category: str = ""

    @field_validator("leave_category")
    @classmethod
    def validate_leave_category(cls, value: str) -> str:
        if value and value not in {"skilled", "unskilled"}:
            raise ValueError("Choose Skilled or Unskilled.")
        return value

    @field_validator("decision")
    @classmethod
    def validate_decision(cls, value: str) -> str:
        if value not in {"approve", "decline"}:
            raise ValueError("Choose approve or decline.")
        return value


@router.post("/api/staff/account-requests", status_code=201)
def submit_staff_account_request(data: AccountRequestInput, request: Request):
    enforce_same_origin(request)
    from datetime import datetime, timezone
    now = datetime.now(timezone.utc).isoformat()
    with closing(connect()) as connection:
        existing = connection.execute(
            f"SELECT id FROM portal_users WHERE email = {PLACEHOLDER}", [data.email]
        ).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An account already exists for this email address.")
        pending = connection.execute(
            f"SELECT id FROM portal_account_requests WHERE email = {PLACEHOLDER} AND status = 'pending'",
            [data.email],
        ).fetchone()
        if pending:
            raise HTTPException(status_code=409, detail="A request for this email is already awaiting HR review.")
        with transaction(connection):
            connection.execute(
                f"INSERT INTO portal_account_requests (email, status, requested_at) VALUES ({PLACEHOLDER}, 'pending', {PLACEHOLDER})",
                [data.email, now],
            )
    return {"status": "request_submitted", "message": "Your request has been sent to Malens HR for review."}


@router.get("/api/hr/account-requests")
def list_staff_account_requests(request: Request, response: Response):
    require_role(request, "hr")
    response.headers["Cache-Control"] = "no-store"
    with closing(connect()) as connection:
        rows = connection.execute(
            """SELECT id, email, status, requested_at, reviewed_at
            FROM portal_account_requests ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, requested_at DESC
            LIMIT 200"""
        ).fetchall()
    return {"items": [dict(row) for row in rows]}


@router.post("/api/hr/account-requests/{request_id}/review")
def review_staff_account_request(request_id: int, data: AccountRequestReviewInput, request: Request):
    enforce_same_origin(request)
    hr_user = require_role(request, "hr")
    from datetime import datetime, timezone
    reviewed_at = datetime.now(timezone.utc).isoformat()
    with closing(connect()) as connection:
        row = connection.execute(
            f"SELECT id, email, status FROM portal_account_requests WHERE id = {PLACEHOLDER}",
            [request_id],
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Account request not found.")
        if row["status"] != "pending":
            raise HTTPException(status_code=409, detail="This request has already been reviewed.")
        if data.decision == "decline":
            with transaction(connection):
                connection.execute(
                    f"UPDATE portal_account_requests SET status = 'declined', reviewed_at = {PLACEHOLDER}, reviewed_by = {PLACEHOLDER} WHERE id = {PLACEHOLDER}",
                    [reviewed_at, hr_user["id"], request_id],
                )
            return {"status": "declined"}
        full_name = data.full_name.strip()
        if len(full_name) < 2:
            raise HTTPException(status_code=422, detail="Enter the staff member's full name before approving.")
        if data.leave_category not in {"skilled", "unskilled"}:
            raise HTTPException(status_code=422, detail="Select whether this staff member is Skilled or Unskilled.")
        existing = connection.execute(
            f"SELECT id FROM portal_users WHERE email = {PLACEHOLDER}", [row["email"]]
        ).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An account already exists for this email address.")
        raw_token = secrets.token_urlsafe(36)
        token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
        expires_at = time.time() + 48 * 60 * 60
        with transaction(connection):
            connection.execute(
                f"""INSERT INTO portal_invitations
                (email, full_name, staff_id, department, token_hash, expires_at, created_at, leave_category)
                VALUES ({PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER})""",
                [row["email"], full_name, data.staff_id.strip(), data.department.strip(),
                 token_hash, expires_at, reviewed_at, data.leave_category],
            )
            connection.execute(
                f"UPDATE portal_account_requests SET status = 'approved', reviewed_at = {PLACEHOLDER}, reviewed_by = {PLACEHOLDER} WHERE id = {PLACEHOLDER}",
                [reviewed_at, hr_user["id"], request_id],
            )
        base_url = os.getenv("PORTAL_BASE_URL", "").strip().rstrip("/")
        # Preview invitations must point back to the same deployment that
        # created the token; the production database/environment may differ.
        if os.getenv("VERCEL_ENV", "").strip().lower() == "preview" or not base_url:
            base_url = str(request.base_url).rstrip("/")
        invite_url = base_url + "/staff/activate?token=" + raw_token
        try:
            send_staff_invitation(row["email"], full_name, invite_url)
        except Exception:
            with transaction(connection):
                connection.execute(
                    f"DELETE FROM portal_invitations WHERE token_hash = {PLACEHOLDER}", [token_hash]
                )
                connection.execute(
                    f"UPDATE portal_account_requests SET status = 'pending', reviewed_at = NULL, reviewed_by = NULL WHERE id = {PLACEHOLDER}",
                    [request_id],
                )
            raise HTTPException(status_code=503, detail="Approval was not completed because the setup email could not be sent. Please try again.")
    return {"status": "approved", "email": row["email"]}



# Attendance management -------------------------------------------------------

MALENS_BRANCHES = ("Ijede", "Library", "Ebute", "Agric", "Odogunyan", "Lekki")


class ClockInInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    branch: str = Field(min_length=2, max_length=40)

    @field_validator("branch")
    @classmethod
    def validate_branch(cls, value: str) -> str:
        value = value.strip()
        if value not in MALENS_BRANCHES:
            raise ValueError("Select a valid Malens branch.")
        return value


def utc_now_iso() -> str:
    from datetime import datetime, timezone
    return datetime.now(timezone.utc).isoformat()


@router.get("/api/staff/attendance/current")
def staff_current_attendance(request: Request, response: Response):
    user = require_role(request, "staff")
    response.headers["Cache-Control"] = "no-store"
    with closing(connect()) as connection:
        row = connection.execute(
            f"""SELECT id, branch, clock_in_at, clock_out_at, status
            FROM portal_attendance WHERE user_id = {PLACEHOLDER} AND clock_out_at IS NULL
            ORDER BY id DESC LIMIT 1""",
            [user["id"]],
        ).fetchone()
    return {"active_shift": dict(row) if row else None, "branches": list(MALENS_BRANCHES)}


@router.get("/api/staff/attendance/history")
def staff_attendance_history(request: Request, response: Response, limit: int = 50):
    user = require_role(request, "staff")
    response.headers["Cache-Control"] = "no-store"
    limit = max(1, min(limit, 100))
    with closing(connect()) as connection:
        rows = connection.execute(
            f"""SELECT id, branch, clock_in_at, clock_out_at, status
            FROM portal_attendance WHERE user_id = {PLACEHOLDER}
            ORDER BY clock_in_at DESC LIMIT {PLACEHOLDER}""",
            [user["id"], limit],
        ).fetchall()
    return {"items": [dict(row) for row in rows]}


@router.post("/api/staff/attendance/clock-in", status_code=201)
def staff_clock_in(data: ClockInInput, request: Request):
    enforce_same_origin(request)
    user = require_role(request, "staff")
    timestamp = utc_now_iso()
    with closing(connect()) as connection:
        with transaction(connection):
            # Lock the staff row in PostgreSQL so simultaneous requests cannot
            # create two open shifts for the same employee.
            connection.execute(
                f"SELECT id FROM portal_users WHERE id = {PLACEHOLDER} FOR UPDATE" if USE_POSTGRES
                else f"SELECT id FROM portal_users WHERE id = {PLACEHOLDER}",
                [user["id"]],
            ).fetchone()
            active = connection.execute(
                f"SELECT id FROM portal_attendance WHERE user_id = {PLACEHOLDER} AND clock_out_at IS NULL LIMIT 1",
                [user["id"]],
            ).fetchone()
            if active:
                raise HTTPException(status_code=409, detail="You are already clocked in. Clock out before starting another shift.")
            connection.execute(
                f"""INSERT INTO portal_attendance
                (user_id, branch, clock_in_at, status, created_at, updated_at)
                VALUES ({PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER}, 'present', {PLACEHOLDER}, {PLACEHOLDER})""",
                [user["id"], data.branch, timestamp, timestamp, timestamp],
            )
    return {"status": "clocked_in", "branch": data.branch, "clock_in_at": timestamp}


@router.post("/api/staff/attendance/clock-out")
def staff_clock_out(request: Request):
    enforce_same_origin(request)
    user = require_role(request, "staff")
    timestamp = utc_now_iso()
    with closing(connect()) as connection:
        with transaction(connection):
            active = connection.execute(
                f"""SELECT id, branch FROM portal_attendance
                WHERE user_id = {PLACEHOLDER} AND clock_out_at IS NULL ORDER BY id DESC LIMIT 1""",
                [user["id"]],
            ).fetchone()
            if not active:
                raise HTTPException(status_code=409, detail="There is no active shift to clock out from.")
            connection.execute(
                f"UPDATE portal_attendance SET clock_out_at = {PLACEHOLDER}, updated_at = {PLACEHOLDER} WHERE id = {PLACEHOLDER}",
                [timestamp, timestamp, active["id"]],
            )
    return {"status": "clocked_out", "branch": active["branch"], "clock_out_at": timestamp}


@router.get("/api/hr/attendance")
def hr_attendance(
    request: Request,
    response: Response,
    date_from: str | None = None,
    date_to: str | None = None,
    branch: str | None = None,
    staff_id: int | None = None,
):
    require_role(request, "hr")
    response.headers["Cache-Control"] = "no-store"
    clauses = []
    params: list[Any] = []
    from datetime import date as date_type, datetime, time as time_type, timedelta, timezone
    wat = timezone(timedelta(hours=1))
    try:
        if date_from:
            start_local = datetime.combine(date_type.fromisoformat(date_from), time_type.min, tzinfo=wat)
            clauses.append(f"a.clock_in_at >= {PLACEHOLDER}")
            params.append(start_local.astimezone(timezone.utc).isoformat())
        if date_to:
            end_local = datetime.combine(date_type.fromisoformat(date_to) + timedelta(days=1), time_type.min, tzinfo=wat)
            clauses.append(f"a.clock_in_at < {PLACEHOLDER}")
            params.append(end_local.astimezone(timezone.utc).isoformat())
    except ValueError:
        raise HTTPException(status_code=400, detail="Enter a valid attendance date filter.")
    if branch and branch in MALENS_BRANCHES:
        clauses.append(f"a.branch = {PLACEHOLDER}")
        params.append(branch)
    if staff_id:
        clauses.append(f"a.user_id = {PLACEHOLDER}")
        params.append(staff_id)
    where = ("WHERE " + " AND ".join(clauses)) if clauses else ""
    with closing(connect()) as connection:
        rows = connection.execute(
            f"""SELECT a.id, a.user_id, u.full_name, u.email, u.staff_id,
            a.branch, a.clock_in_at, a.clock_out_at, a.status
            FROM portal_attendance a JOIN portal_users u ON u.id = a.user_id
            {where}
            ORDER BY a.clock_in_at DESC LIMIT 1000""",
            params,
        ).fetchall()
    return {"items": [dict(row) for row in rows], "branches": list(MALENS_BRANCHES)}


# Staff–HR messaging ---------------------------------------------------------

class PortalMessageInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    body: str = Field(min_length=1, max_length=5000)

    @field_validator("body")
    @classmethod
    def trim_message_body(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Write a message before sending.")
        return value


class MessageStatusInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: str) -> str:
        if value not in {"open", "resolved"}:
            raise ValueError("Choose open or resolved.")
        return value


def get_or_create_message_thread(connection, staff_user_id: int, timestamp: str):
    connection.execute(
        f"""INSERT INTO portal_message_threads (staff_user_id, status, created_at, updated_at)
        VALUES ({PLACEHOLDER}, 'open', {PLACEHOLDER}, {PLACEHOLDER})
        ON CONFLICT (staff_user_id) DO NOTHING""",
        [staff_user_id, timestamp, timestamp],
    )
    return connection.execute(
        f"SELECT id, status FROM portal_message_threads WHERE staff_user_id = {PLACEHOLDER}",
        [staff_user_id],
    ).fetchone()


def message_dict(row):
    return {
        "id": row["id"], "sender_role": row["sender_role"],
        "sender_name": row["sender_name"], "body": row["body"],
        "created_at": row["created_at"], "read_at": row["read_at"],
    }


@router.get("/api/staff/messages")
def staff_messages(request: Request, response: Response):
    user = require_role(request, "staff")
    response.headers["Cache-Control"] = "no-store"
    with closing(connect()) as connection:
        thread = connection.execute(
            f"SELECT id, status FROM portal_message_threads WHERE staff_user_id = {PLACEHOLDER}",
            [user["id"]],
        ).fetchone()
        if not thread:
            return {"thread": None, "items": []}
        with transaction(connection):
            connection.execute(
                f"UPDATE portal_messages SET read_at = {PLACEHOLDER} WHERE thread_id = {PLACEHOLDER} AND sender_role = 'hr' AND read_at IS NULL",
                [utc_now_iso(), thread["id"]],
            )
        rows = connection.execute(
            f"""SELECT m.id, m.sender_role, u.full_name AS sender_name, m.body, m.created_at, m.read_at
            FROM portal_messages m JOIN portal_users u ON u.id = m.sender_user_id
            WHERE m.thread_id = {PLACEHOLDER} ORDER BY m.created_at ASC, m.id ASC LIMIT 500""",
            [thread["id"]],
        ).fetchall()
    return {"thread": {"status": thread["status"]}, "items": [message_dict(row) for row in rows]}


@router.post("/api/staff/messages", status_code=201)
def send_staff_message(data: PortalMessageInput, request: Request):
    enforce_same_origin(request)
    user = require_role(request, "staff")
    timestamp = utc_now_iso()
    with closing(connect()) as connection:
        with transaction(connection):
            thread = get_or_create_message_thread(connection, user["id"], timestamp)
            connection.execute(
                f"INSERT INTO portal_messages (thread_id, sender_user_id, sender_role, body, created_at) VALUES ({PLACEHOLDER}, {PLACEHOLDER}, 'staff', {PLACEHOLDER}, {PLACEHOLDER})",
                [thread["id"], user["id"], data.body, timestamp],
            )
            connection.execute(
                f"UPDATE portal_message_threads SET status = 'open', updated_at = {PLACEHOLDER} WHERE id = {PLACEHOLDER}",
                [timestamp, thread["id"]],
            )
    return {"status": "sent", "created_at": timestamp}


@router.get("/api/hr/messages")
def hr_message_threads(request: Request, response: Response):
    require_role(request, "hr")
    response.headers["Cache-Control"] = "no-store"
    with closing(connect()) as connection:
        rows = connection.execute("""
            SELECT t.id AS thread_id, t.staff_user_id, t.status, t.updated_at,
                   u.full_name, u.email, u.staff_id,
                   (SELECT m.body FROM portal_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_message,
                   (SELECT m.created_at FROM portal_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_message_at,
                   (SELECT COUNT(*) FROM portal_messages m WHERE m.thread_id = t.id AND m.sender_role = 'staff' AND m.read_at IS NULL) AS unread_count
            FROM portal_message_threads t JOIN portal_users u ON u.id = t.staff_user_id
            WHERE u.role = 'staff' AND u.is_active = 1
            ORDER BY t.updated_at DESC LIMIT 500
        """).fetchall()
    return {"items": [dict(row) for row in rows]}


@router.get("/api/hr/messages/{staff_user_id}")
def hr_get_staff_messages(staff_user_id: int, request: Request, response: Response):
    require_role(request, "hr")
    response.headers["Cache-Control"] = "no-store"
    with closing(connect()) as connection:
        staff = connection.execute(
            f"SELECT id, full_name, email, staff_id FROM portal_users WHERE id = {PLACEHOLDER} AND role = 'staff' AND is_active = 1",
            [staff_user_id],
        ).fetchone()
        if not staff:
            raise HTTPException(status_code=404, detail="Staff account not found.")
        thread = connection.execute(
            f"SELECT id, status FROM portal_message_threads WHERE staff_user_id = {PLACEHOLDER}",
            [staff_user_id],
        ).fetchone()
        if not thread:
            return {"staff": dict(staff), "thread": None, "items": []}
        with transaction(connection):
            connection.execute(
                f"UPDATE portal_messages SET read_at = {PLACEHOLDER} WHERE thread_id = {PLACEHOLDER} AND sender_role = 'staff' AND read_at IS NULL",
                [utc_now_iso(), thread["id"]],
            )
        rows = connection.execute(
            f"""SELECT m.id, m.sender_role, u.full_name AS sender_name, m.body, m.created_at, m.read_at
            FROM portal_messages m JOIN portal_users u ON u.id = m.sender_user_id
            WHERE m.thread_id = {PLACEHOLDER} ORDER BY m.created_at ASC, m.id ASC LIMIT 500""",
            [thread["id"]],
        ).fetchall()
    return {"staff": dict(staff), "thread": {"status": thread["status"]}, "items": [message_dict(row) for row in rows]}


@router.post("/api/hr/messages/{staff_user_id}/reply", status_code=201)
def hr_reply_to_staff(staff_user_id: int, data: PortalMessageInput, request: Request):
    enforce_same_origin(request)
    hr_user = require_role(request, "hr")
    timestamp = utc_now_iso()
    with closing(connect()) as connection:
        with transaction(connection):
            staff = connection.execute(
                f"SELECT id FROM portal_users WHERE id = {PLACEHOLDER} AND role = 'staff' AND is_active = 1",
                [staff_user_id],
            ).fetchone()
            if not staff:
                raise HTTPException(status_code=404, detail="Staff account not found.")
            thread = get_or_create_message_thread(connection, staff_user_id, timestamp)
            connection.execute(
                f"INSERT INTO portal_messages (thread_id, sender_user_id, sender_role, body, created_at) VALUES ({PLACEHOLDER}, {PLACEHOLDER}, 'hr', {PLACEHOLDER}, {PLACEHOLDER})",
                [thread["id"], hr_user["id"], data.body, timestamp],
            )
            connection.execute(
                f"UPDATE portal_message_threads SET status = 'open', updated_at = {PLACEHOLDER} WHERE id = {PLACEHOLDER}",
                [timestamp, thread["id"]],
            )
    return {"status": "sent", "created_at": timestamp}


@router.post("/api/hr/messages/{staff_user_id}/status")
def hr_update_message_status(staff_user_id: int, data: MessageStatusInput, request: Request):
    enforce_same_origin(request)
    hr_user = require_role(request, "hr")
    timestamp = utc_now_iso()
    with closing(connect()) as connection:
        with transaction(connection):
            thread = connection.execute(
                f"SELECT id FROM portal_message_threads WHERE staff_user_id = {PLACEHOLDER}",
                [staff_user_id],
            ).fetchone()
            if not thread:
                raise HTTPException(status_code=404, detail="Conversation not found.")
            connection.execute(
                f"UPDATE portal_message_threads SET status = {PLACEHOLDER}, updated_at = {PLACEHOLDER} WHERE id = {PLACEHOLDER}",
                [data.status, timestamp, thread["id"]],
            )
            connection.execute(
                f"INSERT INTO portal_audit_log (actor_user_id, action, target_user_id, details, created_at) VALUES ({PLACEHOLDER}, 'staff_message_thread_status_changed', {PLACEHOLDER}, {PLACEHOLDER}, {PLACEHOLDER})",
                [hr_user["id"], staff_user_id, data.status, timestamp],
            )
    return {"status": data.status}
