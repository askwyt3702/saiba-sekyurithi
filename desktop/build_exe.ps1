# Windows スタンドアロン実行ファイル (desktop/dist/CyberLabyrinth.exe) をビルドするスクリプト
$ErrorActionPreference = "Stop"

$RepoRoot = Split-Path -Parent $PSScriptRoot
$VenvDir = Join-Path $RepoRoot ".venv-desktop"
$PythonExe = Join-Path $VenvDir "Scripts\python.exe"
$IconPath = Join-Path $PSScriptRoot "app_icon.ico"
$FrontendDist = Join-Path $RepoRoot "frontend\dist"
$BackendDir = Join-Path $RepoRoot "backend"

Write-Host "[1/4] フロントエンドをデスクトップアプリ向けにビルド中..."
docker exec -e VITE_API_BASE="" mystery_frontend npm run build

if (-not (Test-Path $PythonExe)) {
    Write-Host "[2/4] Python 仮想環境 (.venv-desktop) を作成中..."
    python -m venv $VenvDir
    & $PythonExe -m pip install --upgrade pip
    & $PythonExe -m pip install -r (Join-Path $PSScriptRoot "requirements-desktop.txt")
} else {
    Write-Host "[2/4] 既存の .venv-desktop を使用します"
}

Write-Host "[3/4] アプリアイコンを生成中..."
& $PythonExe (Join-Path $PSScriptRoot "make_icon.py")

Write-Host "[4/4] PyInstaller で CyberLabyrinth.exe を生成中..."
& $PythonExe -m PyInstaller `
    --noconfirm `
    --clean `
    --onefile `
    --windowed `
    --name "CyberLabyrinth" `
    --icon $IconPath `
    --distpath (Join-Path $PSScriptRoot "dist") `
    --workpath (Join-Path $PSScriptRoot "build") `
    --specpath $PSScriptRoot `
    --paths $BackendDir `
    --collect-all "webview" `
    --collect-all "pythonnet" `
    --collect-all "clr_loader" `
    --hidden-import "main" `
    --hidden-import "database" `
    --hidden-import "models" `
    --hidden-import "sqlite3" `
    --hidden-import "sqlalchemy.dialects.sqlite" `
    --hidden-import "uvicorn.logging" `
    --hidden-import "uvicorn.loops.auto" `
    --hidden-import "uvicorn.loops.asyncio" `
    --hidden-import "uvicorn.protocols.http.auto" `
    --hidden-import "uvicorn.protocols.http.h11_impl" `
    --hidden-import "uvicorn.lifespan.on" `
    --hidden-import "uvicorn.lifespan.off" `
    --add-data "$FrontendDist;frontend_dist" `
    --add-data "$BackendDir\main.py;backend" `
    --add-data "$BackendDir\database.py;backend" `
    --add-data "$BackendDir\models.py;backend" `
    (Join-Path $PSScriptRoot "desktop_app.py")

Write-Host "完了: $(Join-Path $PSScriptRoot 'dist\CyberLabyrinth.exe')"
