import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from starlette.requests import Request

from backend import main


class AdminAuthTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.database_path = Path(self.temp_dir.name) / "auth.sqlite3"
        self.database_patch = patch.object(main, "DB_PATH", self.database_path)
        self.database_patch.start()
        self.postgres_patch = patch.object(main, "USE_POSTGRES", False)
        self.postgres_patch.start()
        self.database_url_patch = patch.object(main, "DATABASE_URL", None)
        self.database_url_patch.start()
        self.placeholder_patch = patch.object(main, "DB_PLACEHOLDER", "?")
        self.placeholder_patch.start()
        with closing(sqlite3.connect(self.database_path)) as connection, connection:
            connection.execute(
                """
                CREATE TABLE admin_login_attempts (
                    client_key TEXT PRIMARY KEY,
                    window_started_at DOUBLE PRECISION NOT NULL,
                    failed_attempts INTEGER NOT NULL
                )
                """
            )
            connection.execute(
                """
                CREATE TABLE admin_sessions (
                    token_hash TEXT PRIMARY KEY,
                    expires_at DOUBLE PRECISION NOT NULL
                )
                """
            )

    def tearDown(self) -> None:
        self.placeholder_patch.stop()
        self.database_url_patch.stop()
        self.postgres_patch.stop()
        self.database_patch.stop()
        self.temp_dir.cleanup()

    def test_failed_login_limit_is_shared_through_database(self) -> None:
        for _ in range(5):
            self.assertEqual(
                main.check_admin_credentials("192.0.2.1", "wrong", "correct-password"),
                "invalid",
            )

        self.assertEqual(
            main.check_admin_credentials("192.0.2.1", "correct-password", "correct-password"),
            "blocked",
        )

    def test_successful_login_clears_failed_attempts(self) -> None:
        self.assertEqual(
            main.check_admin_credentials("192.0.2.2", "wrong", "correct-password"),
            "invalid",
        )
        self.assertEqual(
            main.check_admin_credentials("192.0.2.2", "correct-password", "correct-password"),
            "authenticated",
        )
        self.assertEqual(
            main.check_admin_credentials("192.0.2.2", "wrong", "correct-password"),
            "invalid",
        )

    def test_session_survives_workers_and_logout_revokes_it(self) -> None:
        token = main.create_admin_session()

        def request_for(value: str) -> Request:
            return Request({
                "type": "http",
                "method": "GET",
                "path": "/api/admin/session",
                "headers": [(b"cookie", f"{main.ADMIN_SESSION_COOKIE}={value}".encode())],
                "query_string": b"",
                "server": ("testserver", 80),
                "client": ("127.0.0.1", 1234),
                "scheme": "http",
            })

        self.assertTrue(main.has_admin_session(request_for(token)))
        main.revoke_admin_session(token)
        self.assertFalse(main.has_admin_session(request_for(token)))


if __name__ == "__main__":
    unittest.main()
