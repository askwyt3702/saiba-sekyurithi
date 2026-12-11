# CYBER LABYRINTH — Windows デスクトップアプリ

Python（`FastAPI` + `SQLite` + `pywebview`）の単一プロセスで、バックエンド API とゲーム画面をまとめてネイティブウィンドウとして起動するデスクトップアプリ版です。

## 構成の特徴
- **ブラウザ不要・Docker 不要**: ダブルクリックで専用ウィンドウ（Windows Edge WebView2）が開きます。
- **セーブデータのローカル永続化**: SQLite DB と設定・図鑑・ストーリー記録は `%LOCALAPPDATA%\CyberLabyrinth` に自動保存されます。
- **Web 版と 100% 共通コード**: 既存の FastAPI バックエンド・React ゲーム画面・全テストをそのまま活かしています。

## Python から直接起動する
```powershell
# 初回のみ依存関係をインストール
python -m venv .venv-desktop
.venv-desktop\Scripts\python.exe -m pip install -r desktop\requirements-desktop.txt

# ビルド済みフロントがある状態で起動
.venv-desktop\Scripts\python.exe desktop\desktop_app.py
```

## Windows 実行ファイル（`CyberLabyrinth.exe`）を作る
```powershell
powershell -ExecutionPolicy Bypass -File desktop\build_exe.ps1
```
成功すると `desktop\dist\CyberLabyrinth.exe` が生成されます。この `.exe` 単体で他の Windows PC でもそのまま起動できます。
