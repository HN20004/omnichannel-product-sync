"""publish.py - روتر انتشار محصول در کانال‌های omnichannel."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Product
from app.schemas import ChannelPublicationResponse, PublishRequest
from app.services.publish_service import publish_product_to_channels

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