"""database.py - پیکربندی اتصال پایگاه داده و سشن‌های دیتابیس SQLAlchemy."""

from __future__ import annotations

from pathlib import Path
from typing import Generator

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, declarative_base, sessionmaker

# مسیر پایدار فایل دیتابیس درون پوشه backend (بستگی به دایرکتوری اجرا را 제거 می‌کند)
BASE_DIR = Path(__file__).resolve().parent.parent  # دایرکتوری backend/
SQLALCHEMY_DATABASE_URL = f"sqlite:///{BASE_DIR / 'products.db'}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},  # مورد نیاز برای SQLite در FastAPI
)

@event.listens_for(engine, "connect")
  def _set_sqlite_pragma(dbapi_connection, connection_record) -> None:
      """فعال‌سازی کلیدهای خارجی در هر اتصال جدید SQLite."""
      cursor = dbapi_connection.cursor()
      cursor.execute("PRAGMA foreign_keys=ON")
      cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """گeneiـتر session دیتابیس برای استفاده به عنوان dependency در FastAPI."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
