"""CYBER LABYRINTH — SECTOR 06 // DECK BREACH Windows デスクトップアプリ本体。

Python (FastAPI + SQLite + pywebview) の単一プロセスで、
バックエンドAPIとビルド済みフロントエンドをローカル配信し、
ブラウザを開かずに専用デスクトップウィンドウとして起動する。
"""
from __future__ import annotations

import argparse
import json
import mimetypes
import os
import socket
import sys
import threading
import time
import urllib.request
from pathlib import Path

from fastapi import HTTPException
from fastapi.responses import FileResponse
import uvicorn


APP_TITLE = "CYBER LABYRINTH — SECTOR 06 // DECK BREACH"
APP_DIR_NAME = "CyberLabyrinth"


def _register_web_mimetypes() -> None:
    """Windows 環境のレジストリ設定で .js が text/plain になる不具合を防ぐ。"""
    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("application/javascript", ".mjs")
    mimetypes.add_type("text/css", ".css")
    mimetypes.add_type("image/svg+xml", ".svg")
    mimetypes.add_type("image/webp", ".webp")
    mimetypes.add_type("image/png", ".png")
    mimetypes.add_type("image/jpeg", ".jpg")
    mimetypes.add_type("audio/mpeg", ".mp3")
    mimetypes.add_type("video/mp4", ".mp4")


def _resolve_paths() -> tuple[Path, Path]:
    """開発時と PyInstaller 単体 .exe 実行時の両方で backend / frontend_dist の場所を解決する。"""
    frozen_base = getattr(sys, "_MEIPASS", None)
    if frozen_base:
        base = Path(frozen_base)
        return base / "backend", base / "frontend_dist"
    repo_root = Path(__file__).resolve().parent.parent
    return repo_root / "backend", repo_root / "frontend" / "dist"


def _user_data_dir() -> Path:
    """セーブデータ（SQLite DB と WebView ストレージ）を保存するユーザー専用フォルダを返す。"""
    local_app_data = os.getenv("LOCALAPPDATA")
    base = Path(local_app_data) / APP_DIR_NAME if local_app_data else Path.home() / f".{APP_DIR_NAME.lower()}"
    base.mkdir(parents=True, exist_ok=True)
    return base


def _find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def _mount_frontend(app, static_dir: Path) -> None:
    """ビルド済みゲーム画面(frontend/dist)を FastAPI から配信する（/api/* は優先維持）。"""
    resolved_root = static_dir.resolve()
    index_html = resolved_root / "index.html"
    if not index_html.is_file():
        raise FileNotFoundError(
            f"ビルド済みフロントエンドが見つかりません: {index_html}\n"
            "先に frontend を VITE_API_BASE=\"\" でビルドしてください。"
        )

    @app.get("/", include_in_schema=False)
    def serve_index():
        return FileResponse(index_html, media_type="text/html; charset=utf-8")

    @app.get("/{asset_path:path}", include_in_schema=False)
    def serve_static_or_spa(asset_path: str):
        if asset_path.startswith("api/") or asset_path == "api":
            raise HTTPException(status_code=404, detail="not_found")
        candidate = (resolved_root / asset_path).resolve()
        try:
            candidate.relative_to(resolved_root)
        except ValueError as exc:
            raise HTTPException(status_code=404, detail="not_found") from exc
        if candidate.is_file():
            media_type, _ = mimetypes.guess_type(str(candidate))
            return FileResponse(candidate, media_type=media_type)
        return FileResponse(index_html, media_type="text/html; charset=utf-8")


def _wait_until_ready(base_url: str, timeout_sec: float = 15.0) -> None:
    deadline = time.monotonic() + timeout_sec
    health_url = f"{base_url}/api/health"
    last_error: Exception | None = None
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(health_url, timeout=1.0) as res:
                if res.status == 200:
                    return
        except Exception as exc:  # noqa: BLE001
            last_error = exc
            time.sleep(0.1)
    raise RuntimeError(f"内蔵サーバーの起動がタイムアウトしました: {last_error}")


def _run_smoke_test(base_url: str, report_path: str | None = None) -> None:
    """組み込み FastAPI + 静的配信 + SQLite 永続化が正常に動くことを自動検証する。"""
    with urllib.request.urlopen(f"{base_url}/api/health", timeout=3.0) as res:
        assert res.status == 200
        health = json.loads(res.read().decode("utf-8"))
        assert health == {"status": "ok"}

    with urllib.request.urlopen(f"{base_url}/", timeout=3.0) as res:
        assert res.status == 200
        html = res.read().decode("utf-8")
        assert '<div id="root"></div>' in html

    req = urllib.request.Request(
        f"{base_url}/api/players",
        data=json.dumps({"name": "smoke_check"}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=3.0) as res:
        assert res.status == 201
        created = json.loads(res.read().decode("utf-8"))
        player_id = created["playerId"]

    with urllib.request.urlopen(f"{base_url}/api/players/{player_id}", timeout=3.0) as res:
        assert res.status == 200
        fetched = json.loads(res.read().decode("utf-8"))
        assert fetched["name"] == "smoke_check"

    summary = {"status": "passed", "baseUrl": base_url, "health": health, "playerId": player_id}
    if report_path:
        Path(report_path).write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    if sys.stdout is not None:
        print(f"SMOKE TEST PASSED ({base_url})")


def main() -> int:
    parser = argparse.ArgumentParser(description=APP_TITLE)
    parser.add_argument(
        "--smoke-test",
        action="store_true",
        help="ウィンドウを開かず内蔵サーバー・フロント配信・SQLite APIの動作を自動検証して終了する",
    )
    parser.add_argument(
        "--smoke-report",
        default=None,
        help="--smoke-test の検証結果を書き出す JSON ファイルパス",
    )
    args = parser.parse_args()

    _register_web_mimetypes()
    backend_dir, static_dir = _resolve_paths()
    data_dir = _user_data_dir()

    if args.smoke_test:
        import tempfile

        tmp_db = Path(tempfile.mkdtemp(prefix="cyber-labyrinth-smoke-")) / "smoke.db"
        os.environ["DATABASE_URL"] = f"sqlite:///{tmp_db.as_posix()}"
    else:
        db_file = data_dir / "cyber_labyrinth.db"
        os.environ.setdefault("DATABASE_URL", f"sqlite:///{db_file.as_posix()}")

    port = _find_free_port()
    base_url = f"http://127.0.0.1:{port}"
    os.environ.setdefault("CORS_ORIGINS", base_url)

    if str(backend_dir) not in sys.path:
        sys.path.insert(0, str(backend_dir))

    import main as backend_main  # noqa: E402

    _mount_frontend(backend_main.app, static_dir)

    config = uvicorn.Config(
        backend_main.app,
        host="127.0.0.1",
        port=port,
        log_config=None,
        access_log=False,
    )
    server = uvicorn.Server(config)
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()

    try:
        _wait_until_ready(base_url)
        if args.smoke_test:
            _run_smoke_test(base_url, args.smoke_report)
            return 0

        import webview  # noqa: E402

        webview_storage = data_dir / "webview_data"
        webview_storage.mkdir(parents=True, exist_ok=True)
        webview.create_window(
            APP_TITLE,
            f"{base_url}/",
            width=1280,
            height=760,
            min_size=(960, 560),
            background_color="#071120",
        )
        webview.start(private_mode=False, storage_path=str(webview_storage))
        return 0
    finally:
        server.should_exit = True
        thread.join(timeout=3.0)


if __name__ == "__main__":
    raise SystemExit(main())
