"""publish.py - روتر انتشار محصول در کانال‌های omnichannel."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Channel, Product
from app.schemas import ChannelPublicationResponse, PublishRequest
from app.services.publish_service import publish_product_to_channels, sync_product_to_channel

router = APIRouter(prefix="/api/products", tags=["publish"])

@router.post("/publish-all-unpublished")
def publish_all_unpublished(
    db: Session = Depends(get_db),
):
    # فقط productهایی که حداقل در یک کانال فعال، status != 'synced' دارند
    products = (
        db.query(Product)
        .options(selectinload(Product.publications))
        .all()
    )

    active_channels = (
        db.query(Channel)
        .filter(Channel.is_active == True)
        .all()
    )
    if not active_channels:
        raise HTTPException(status_code=400, detail="هیچ کانال فعالی وجود ندارد")

    channel_ids = [c.id for c in active_channels]
    published_count = 0

    for product in products:
        already_synced = any(
            p.status == "synced" for p in (product.publications or [])
        )
        if already_synced:
            continue

        try:
            publish_product_to_channels(db, product.id, channel_ids)
            published_count += 1
        except Exception:
            continue  # اگر یکی خطا داد، بقیه را ادامه بده

    return {"published_count": published_count}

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

