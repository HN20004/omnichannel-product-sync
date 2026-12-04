"""publish.py - روتر انتشار محصول در کانال‌های omnichannel."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Product
from app.schemas import ChannelPublicationResponse, PublishRequest
from app.services.publish_service import publish_product_to_channels, sync_product_to_channel

router = APIRouter(prefix="/api/products", tags=["publish"])


@router.post(
    "/{product_id}/publish",
    response_model=list[ChannelPublicationResponse],
)
def publish_product(
    product_id: int,
    payload: PublishRequest,
    db: Session = Depends(get_db),
):
    """محصول را در کانال‌های مشخص منتشر می‌کند.

    Args:
        product_id: شناسه محصول.
        payload: بدنه درخواست شامل لیست ``channel_ids``.
        db: نشست دیتابیس تزریق شده از طریق ``get_db``.

    Returns:
        لیستی از نتایج انتشار به صورت ``ChannelPublicationResponse``.
    """
    try:
        return publish_product_to_channels(db, product_id, payload.channel_ids)
    except ValueError as exc:
        if str(exc) == "PRODUCT_NOT_FOUND":
            raise HTTPException(status_code=404, detail="Product not found")
        raise HTTPException(status_code=400, detail=str(exc))


@router.post(
    "/{product_id}/sync/{channel_id}",
    response_model=ChannelPublicationResponse,
)
def sync_product(
    product_id: int,
    channel_id: str,
    db: Session = Depends(get_db),
):
    """همگام‌سازی (sync) یک محصول در یک کانال خاص.

    این endpoint فقط برای publication‌هایی که قبلاً منتشر شده‌اند القا می‌شود
    و is_update=True ارسال می‌کند تا در مارکت‌پلیس stock=0 در زمان sync مجاز باشد.
    """

    try:
        return sync_product_to_channel(db, product_id, channel_id)
    except ValueError as exc:
        msg = str(exc)
        if msg == "PRODUCT_NOT_FOUND":
            raise HTTPException(status_code=404, detail="Product not found")
        if msg == "CHANNEL_NOT_FOUND":
            raise HTTPException(status_code=404, detail="Channel not found")
        if msg == "NOT_PUBLISHED_YET":
            raise HTTPException(status_code=400, detail="محصول هنوز در این کانال منتشر نشده است.")
        raise HTTPException(status_code=400, detail=msg)