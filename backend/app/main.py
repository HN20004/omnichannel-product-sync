"""main.py - نقطه ورودی اپلیکیشن FastAPI omnichannel product sync."""

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db, SessionLocal
from app.models import Channel
from app.schemas import ChannelResponse
from contextlib import asynccontextmanager
from app.routers import publish, products, channels
@asynccontextmanager
async def lifespan(app: FastAPI):
    _seed_channels()
    yield


app = FastAPI(title="Omnichannel Product Sync", version="1.0.0",lifespan=lifespan)

# ساخت خودکار جدول‌ها هنگام راه‌اندازی سرور
Base.metadata.create_all(bind=engine)

# رفع خطای اتصال فرانت‌اند به بک‌اند
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(publish.router)
app.include_router(products.router)
app.include_router(channels.router)

# Канаل‌های پیش‌فرض (Mock) را در دیتابیس بساز اگر هنوز وجود ندارند
def _seed_channels() -> None:
    db = SessionLocal()
    try:
        if db.query(Channel).count() == 0:
            db.add_all(
                [
                    Channel(
                        id="marketplace_mock",
                        name="مارکت‌پلیس Mock",
                        channel_type="marketplace",
                        markup_percent=10.0,
                        min_description_length=10,
                        is_active=True,
                    ),
                    Channel(
                        id="messenger_mock",
                        name="پیام‌رسان Mock",
                        channel_type="messenger",
                        markup_percent=0.0,
                        min_description_length=0,
                        is_active=True,
                    ),
                ]
            )
            db.commit()
    finally:
        db.close()



@app.get("/api/channels", response_model=list[ChannelResponse])
def list_channels(db: Session = Depends(get_db)):
    """لیست همه کانال‌ها (برای استفاده در نشر محصول)."""
    return db.query(Channel).all()
