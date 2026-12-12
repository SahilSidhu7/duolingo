"""Database access behind one small async interface.

`D1Database` talks to Cloudflare D1 from a Python Worker; `SqliteDatabase` uses the
standard library for local development and tests. Repositories only depend on the
`Database` protocol, so they run unchanged on both.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Protocol, Sequence

Row = dict[str, Any]
Params = Sequence[Any]
Statement = tuple[str, Params]


@dataclass
class ExecResult:
    last_row_id: int | None
    changes: int


class Database(Protocol):
    async def fetch_all(self, sql: str, params: Params = ()) -> list[Row]: ...

    async def fetch_one(self, sql: str, params: Params = ()) -> Row | None: ...

    async def execute(self, sql: str, params: Params = ()) -> ExecResult: ...

    async def batch(self, statements: list[Statement]) -> None:
        """Run several writes atomically (all or nothing)."""
        ...


# --------------------------------------------------------------------------- D1
def _jsnull() -> Any:
    """JS `null` as seen from Pyodide (older runtimes map it to None)."""
    try:
        from pyodide.ffi import jsnull  # type: ignore[import-not-found]

        return jsnull
    except ImportError:  # pragma: no cover - depends on the Pyodide version
        from js import JSON  # type: ignore[import-not-found]

        return JSON.parse("null")


class D1Database:
    """Adapter over the D1 binding (`env.DB`) exposed to Python Workers via Pyodide."""

    def __init__(self, binding: Any):
        # The Workers SDK wraps bindings in a Python RPC wrapper; use the raw JS object so
        # prepared statements stay real JS values (needed for `batch`).
        self._db = getattr(binding, "_binding", binding)

    @staticmethod
    def _js_params(params: Params) -> list[Any]:
        # Python None becomes JS `undefined`, which D1 rejects; it needs JS `null`.
        jsnull = _jsnull()
        return [jsnull if p is None else (int(p) if isinstance(p, bool) else p) for p in params]

    def _prepare(self, sql: str, params: Params) -> Any:
        stmt = self._db.prepare(sql)
        return stmt.bind(*self._js_params(params)) if params else stmt

    @staticmethod
    def _rows(result: Any) -> list[Row]:
        jsnull = _jsnull()
        raw = result.results
        rows = raw.to_py() if hasattr(raw, "to_py") else (raw or [])
        # Newer Pyodide versions surface SQL NULL as `jsnull` rather than None.
        return [{k: (None if v is jsnull else v) for k, v in dict(r).items()} for r in rows]

    async def fetch_all(self, sql: str, params: Params = ()) -> list[Row]:
        return self._rows(await self._prepare(sql, params).all())

    async def fetch_one(self, sql: str, params: Params = ()) -> Row | None:
        rows = await self.fetch_all(sql, params)
        return rows[0] if rows else None

    async def execute(self, sql: str, params: Params = ()) -> ExecResult:
        result = await self._prepare(sql, params).run()
        meta = result.meta
        return ExecResult(last_row_id=getattr(meta, "last_row_id", None), changes=getattr(meta, "changes", 0) or 0)

    async def batch(self, statements: list[Statement]) -> None:
        if statements:
            from pyodide.ffi import to_js  # type: ignore[import-not-found]

            await self._db.batch(to_js([self._prepare(sql, p) for sql, p in statements]))


# ----------------------------------------------------------------------- SQLite
class SqliteDatabase:
    """Local adapter. Uses one connection; fine for dev servers and tests."""

    def __init__(self, path: str | Path = ":memory:"):
        import sqlite3

        self._conn = sqlite3.connect(str(path), check_same_thread=False, isolation_level=None)
        self._conn.row_factory = sqlite3.Row
        self._conn.execute("PRAGMA foreign_keys = ON")

    def executescript(self, sql: str) -> None:
        self._conn.executescript(sql)

    async def fetch_all(self, sql: str, params: Params = ()) -> list[Row]:
        return [dict(r) for r in self._conn.execute(sql, tuple(params)).fetchall()]

    async def fetch_one(self, sql: str, params: Params = ()) -> Row | None:
        row = self._conn.execute(sql, tuple(params)).fetchone()
        return dict(row) if row else None

    async def execute(self, sql: str, params: Params = ()) -> ExecResult:
        cur = self._conn.execute(sql, tuple(params))
        return ExecResult(last_row_id=cur.lastrowid, changes=cur.rowcount)

    async def batch(self, statements: list[Statement]) -> None:
        self._conn.execute("BEGIN")
        try:
            for sql, params in statements:
                self._conn.execute(sql, tuple(params))
            self._conn.execute("COMMIT")
        except Exception:
            self._conn.execute("ROLLBACK")
            raise


def create_local_database(path: str | Path, migrations_dir: Path) -> SqliteDatabase:
    """Open (and on first run, migrate + seed) a local SQLite file."""
    fresh = str(path) == ":memory:" or not Path(path).exists()
    db = SqliteDatabase(path)
    if fresh:
        for f in sorted(migrations_dir.glob("*.sql")):
            db.executescript(f.read_text(encoding="utf-8"))
    return db
