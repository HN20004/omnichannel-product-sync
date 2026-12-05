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
    failed_count = 0

    for product in products:
        synced_ids = {
            p.channel_id
            for p in (product.publications or [])
            if p.status == "synced"
        }
        pending_ids = [cid for cid in channel_ids if cid not in synced_ids]
        if not pending_ids:
            continue
        
        try:
            results = publish_product_to_channels(db, product.id, pending_ids)
            if any(item.status == "failed" for item in results):
                failed_count += 1
            else:
                published_count += 1
        except Exception as exc:
            failed_count += 1
            # می‌توانی بعداً لاگ کنی: print(exc)

    return {"published_count": published_count, "failed_count": failed_count}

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
        results = publish_product_to_channels(db, product_id, payload.channel_ids)
        failed = [item for item in results if item.status == "failed"]
        if failed:
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "انتشار در حداقل یک کانال ناموفق بود",
                    "results": [
                        ChannelPublicationResponse.model_validate(item).model_dump(mode="json")
                        for item in results
                    ],
                },
            )
        return results
        
    except ValueError as exc:
        if str(exc) == "PRODUCT_NOT_FOUND":
            raise HTTPException(status_code=404, detail="Product not found")
        raise HTTPException(status_code=400, detail=str(exc))


@router.post(
    "/{product_id}/sync/{channel_id}",
    response_model=ChannelPublicationResponse,
)
def sync_product(
    product_id: str,
    channel_id: str,
    db: Session = Depends(get_db),
):
    """همگام‌سازی (sync) یک محصول در یک کانال خاص.

    این endpoint فقط برای publication‌هایی که قبلاً منتشر شده‌اند القا می‌شود
    و is_update=True ارسال می‌کند تا در مارکت‌پلیس stock=0 در زمان sync مجاز باشد.
    """

    try:
        result = sync_product_to_channel(db, product_id, channel_id)
        if result.status == "failed":
            raise HTTPException(
                status_code=422,
                detail={
                    "message": result.last_error_message or "همگام‌سازی ناموفق بود",
                    "result": ChannelPublicationResponse.model_validate(result).model_dump(mode="json"),
                },
            )
        return result

    except ValueError as exc:
        msg = str(exc)
        if msg == "PRODUCT_NOT_FOUND":
            raise HTTPException(status_code=404, detail="Product not found")
        if msg == "CHANNEL_NOT_FOUND":
            raise HTTPException(status_code=404, detail="Channel not found")
        if msg == "NOT_PUBLISHED_YET":
            raise HTTPException(status_code=400, detail="محصول هنوز در این کانال منتشر نشده است.")
        raise HTTPException(status_code=400, detail=msg)

