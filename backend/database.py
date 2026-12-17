import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# docker-compose.ymlで設定した環境変数からURLを取得
SQLALCHEMY_DATABASE_URL = os.getenv(
    "DATABASE_URL", 
    "postgresql://detective:secretpassword@db:5432/cyber_mystery"
)

# データベースエンジンの作成(SQLite 利用時はマルチスレッドの FastAPI から安全に読める設定を付ける)
_connect_args = {"check_same_thread": False} if SQLALCHEMY_DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args=_connect_args)

# セッション（DBとのやり取りの窓口）の作成
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# 各テーブルの設計図のベースとなるクラス
Base = declarative_base()