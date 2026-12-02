"""main.py - نقطه ورودی اپلیکیشن FastAPI omnichannel product sync."""

from fastapi import FastAPI

from app.routers import publish

app = FastAPI(title="Omnichannel Product Sync", version="1.0.0")

app.include_router(publish.router)
