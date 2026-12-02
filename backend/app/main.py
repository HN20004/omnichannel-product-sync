"""main.py - نقطه ورودی اپلیکیشن FastAPI omnichannel product sync."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine
from app.routers import publish, products

app = FastAPI(title="Omnichannel Product Sync", version="1.0.0")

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
