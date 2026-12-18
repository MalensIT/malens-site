import hashlib
import hmac
import os
import secrets
import sqlite3
import time
from contextlib import closing
from pathlib import Path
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
COOKIE_SECURE = os.getenv("ADMIN_COOKIE_SECURE", "false").strip().lower() in {"1", "true", "yes", "on"}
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


def connect():
    if USE_POSTGRES:
        return psycopg.connect(DATABASE_URL, row_factory=dict_row)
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
            used_at TEXT, revoked_at TEXT
        )""",
        """CREATE TABLE IF NOT EXISTS portal_audit_log (
            id BIGSERIAL PRIMARY KEY, actor_user_id BIGINT, action TEXT NOT NULL,
            target_user_id BIGINT, details TEXT NOT NULL, created_at TEXT NOT NULL
        )""",
    ]
    if not USE_POSTGRES:
        statements[4] = """CREATE TABLE IF NOT EXISTS portal_invitations (
            id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, full_name TEXT NOT NULL,
            staff_id TEXT, department TEXT, token_hash TEXT NOT NULL UNIQUE,
            expires_at DOUBLE PRECISION NOT NULL, created_at TEXT NOT NULL, used_at TEXT, revoked_at TEXT
        )"""
        statements[5] = """CREATE TABLE IF NOT EXISTS portal_audit_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT, actor_user_id INTEGER, action TEXT NOT NULL,
            target_user_id INTEGER, details TEXT NOT NULL, created_at TEXT NOT NULL
        )"""
    with closing(connect()) as connection:
        with connection:
            for statement in statements:
                connection.execute(statement)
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


def login_for_role(data: LoginInput, role: str, request: Request, response: Response) -> dict[str, str]:
    client_ip = request.client.host if request.client else "unknown"
    client_key = hashlib.sha256((role + ":" + client_ip).encode()).hexdigest()
    now = time.time()
    with closing(connect()) as connection:
        with connection:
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
            with connection:
                connection.execute(
                    f"UPDATE portal_login_attempts SET failed_attempts = {PLACEHOLDER} WHERE client_key = {PLACEHOLDER}",
                    [failed + 1, client_key],
                )
            raise HTTPException(status_code=401, detail="Email or password is incorrect.")
        with connection:
            connection.execute(
                f"DELETE FROM portal_login_attempts WHERE client_key = {PLACEHOLDER}", [client_key]
            )
        token = secrets.token_urlsafe(40)
        token_hash = hashlib.sha256(token.encode()).hexdigest()
        now = time.time()
        from datetime import datetime, timezone
        with connection:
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
    response.set_cookie(cookie, token, max_age=SESSION_TTL, httponly=True, secure=COOKIE_SECURE,
                        samesite="strict", path=f"/api/{role}")
    response.headers["Cache-Control"] = "no-store"
    return {"status": "authenticated"}


def logout_for_role(request: Request, response: Response, role: str) -> dict[str, str]:
    cookie = HR_COOKIE if role == "hr" else STAFF_COOKIE
    token = request.cookies.get(cookie)
    if token:
        token_hash = hashlib.sha256(token.encode()).hexdigest()
        with closing(connect()) as connection:
            with connection:
                connection.execute(
                    f"DELETE FROM portal_sessions WHERE token_hash = {PLACEHOLDER} AND role = {PLACEHOLDER}",
                    [token_hash, role],
                )
    response.delete_cookie(cookie, path=f"/api/{role}", httponly=True, samesite="strict", secure=COOKIE_SECURE)
    response.headers["Cache-Control"] = "no-store"
    return {"status": "logged_out"}


@router.post("/api/hr/login")
def hr_login(data: LoginInput, request: Request, response: Response):
    return login_for_role(data, "hr", request, response)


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
