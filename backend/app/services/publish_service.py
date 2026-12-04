"""publish_service.py - سرویس انتشار محصول به کانال‌های مختلف."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional

import json
from app.models import Channel, ChannelPublication, Product, PublishLog
from app.services.product_rules import (
    calculate_marketplace_price,
    format_marketplace_listing,
    format_messenger_post,
    validate_for_marketplace,
)


def publish_product_to_channels(
    db, product_id: int, channel_ids: List[str]
) -> List[ChannelPublication]:
    """محصول را در کانال‌های مشخص منتشر می‌کند و رکورد ChannelPublication را ایجاد/بروز می‌کند.

    Args:
        db: نشست SQLAlchemy.
        product_id: شناسه محصول.
        channel_ids: لیست شناسه کانال‌های مقصد.

    Returns:
        لیستی از اشیاء ChannelPublication (یک مورد برای هر کانال معتبر).
    """
    product = db.query(Product).filter(Product.id == product_id).first()
    if product is None:
        raise ValueError("PRODUCT_NOT_FOUND")

    results: List[ChannelPublication] = []

    unique_channel_ids = list(dict.fromkeys(channel_ids))
    for channel_id in unique_channel_ids:
        channel = db.query(Channel).filter(Channel.id == channel_id).first()
        if channel is None:
            continue

        # کانال غیرفعال را پاسخ نمی‌دهیم (رد می‌کنیم / اسکیپ می‌کنیم)
        if not channel.is_active:
            continue

        synced_price = calculate_marketplace_price(product.price, channel.markup_percent)


        status: str = "synced"
        error_code: Optional[str] = None
        error_message: Optional[str] = None

        # قوانین اعتبارسنجی خاص هر کانال از product_rules استفاده می‌شود
        desc = (product.description or "").strip()
        rendered_preview: Optional[str] = None

        pub = (
            db.query(ChannelPublication)
            .filter_by(product_id=product.id, channel_id=channel.id)
            .first()
        )
        is_already_published = pub is not None and pub.synced_at is not None

        # اگر قبلاً در این کانال منتشر شده، دوباره publish نکن – فقط رکورد را برگردان
        if is_already_published:
            results.append(pub)
            continue

        is_update = is_already_published  # False برای انتشار اولیه

        # اعتبارسنجی طول توضیحات بر اساس تنظیمات کانال
        if channel.min_description_length and len(desc) < channel.min_description_length:
            status = "failed"
            error_code = "DESCRIPTION_TOO_SHORT"
            error_message = f"حداقل طول توضیحات برای این کانال {channel.min_description_length} کاراکتر است."

        # اعتبارسنجی اختصاصی مارکت‌پلیس
        elif channel.channel_type == "marketplace":
            product_dict = {
                "title": product.title or "",
                "price": product.price,
                "stock": product.stock,
                "description": desc,
            }
            is_valid, validation_error = validate_for_marketplace(
                product_dict, is_update=is_update
            )
            if not is_valid:
                status = "failed"
                if product.stock <= 0:
                    error_code = "ZERO_STOCK_NOT_ALLOWED"
                else:
                    error_code = "VALIDATION_FAILED"
                error_message = validation_error or "اعتبارسنجی محصول شکست خورد"

        # تولید پیش‌نمایش در صورت موفقیت
        if status == "synced":
            if channel.channel_type == "marketplace":
                rendered_preview = format_marketplace_listing(
                    title=product.title or "",
                    price=synced_price,
                    description=desc,
                    stock=product.stock,
                    category=product.category,
                )
            else:
                rendered_preview = format_messenger_post(
                    title=product.title or "",
                    price=synced_price,
                    description=desc,
                    stock=product.stock,
                    category=product.category,
                )

        if pub is None:
            pub = ChannelPublication(
                product_id=product.id,
                channel_id=channel.id,
            )
            db.add(pub)


        now_utc = datetime.now(timezone.utc)
        pub.status = status
        if status == "synced":
            pub.synced_price = synced_price
            pub.synced_stock = product.stock
            pub.rendered_preview = rendered_preview
            pub.synced_at = now_utc
        pub.last_error_code = error_code
        pub.last_error_message = error_message
        pub.updated_at = now_utc

        # ثبت تاریخچه تلاش در PublishLog (داخل حلقه for)
        payload = {
            "title": product.title,
            "raw_price": product.price,
            "synced_price": synced_price,
            "stock": product.stock,
            "markup_percent": channel.markup_percent,
        }
        log_entry = PublishLog(
            product_id=product.id,
            channel_id=channel.id,
            attempt_status="success" if status == "synced" else "failed",
            error_message=error_message,
            payload_snapshot=json.dumps(payload, ensure_ascii=False),
        )
        db.add(log_entry)

        results.append(pub)

    db.commit()
    return results



def sync_product_to_channel(db, product_id: int, channel_id: str) -> ChannelPublication:
    """همگام‌سازی (sync) یک publication موجود در یک کانال.

    این تابع فقط برای publication‌هایی که قبلاً منتشر شده‌اند
    (synced_at پر است) القا می‌شود و is_update=True ارسال می‌کند
    تا در مارکت‌پلیس stock=0 در زمان sync مجاز باشد.

    Args:
        db: نشست SQLAlchemy.
        product_id: شناسه محصول.
        channel_id: شناسه کانال مقصد.

    Returns:
        اشیای ChannelPublication به‌روز شده.

    Raises:
        ValueError: اگر محصول، کانال یا publication پیدا نشود.
    """
    product = db.query(Product).filter(Product.id == product_id).first()
    if product is None:
        raise ValueError("PRODUCT_NOT_FOUND")

    channel = db.query(Channel).filter(Channel.id == channel_id).first()
    if channel is None:
        raise ValueError("CHANNEL_NOT_FOUND")

    pub = (
        db.query(ChannelPublication)
        .filter_by(product_id=product.id, channel_id=channel.id)
        .first()
    )
    if pub is None or pub.synced_at is None:
        raise ValueError("NOT_PUBLISHED_YET")

    synced_price = calculate_marketplace_price(product.price, channel.markup_percent)

    status: str = "synced"
    error_code: Optional[str] = None
    error_message: Optional[str] = None
    desc = (product.description or "").strip()
    rendered_preview: Optional[str] = None

    # اعتبارسنجی مارکت‌پلیس با is_update=True (اجازه stock=0 هنگام همگام‌سازی)
    if channel.channel_type == "marketplace":
        product_dict = {
            "title": product.title or "",
            "price": product.price,
            "stock": product.stock,
            "description": desc,
        }
        is_valid, validation_error = validate_for_marketplace(
            product_dict, is_update=True
        )
        if not is_valid:
            status = "failed"
            error_code = "SYNC_VALIDATION_FAILED"
            error_message = validation_error or "اعتبارسنجی همگام‌سازی شکست خورد"

    # اعتبارسنجی طول توضیحات (همان قوانین کانال)
    if channel.min_description_length and len(desc) < channel.min_description_length:
        status = "failed"
        error_code = "DESCRIPTION_TOO_SHORT"
        error_message = f"حداقل طول توضیحات برای این کانال {channel.min_description_length} کاراکتر است."

    if status == "synced":
        if channel.channel_type == "marketplace":
            rendered_preview = format_marketplace_listing(
                title=product.title or "",
                price=synced_price,
                description=desc,
                stock=product.stock,
                category=product.category,
            )
        else:
            rendered_preview = format_messenger_post(
                title=product.title or "",
                price=synced_price,
                description=desc,
                stock=product.stock,
                category=product.category,
            )

    now_utc = datetime.now(timezone.utc)
    pub.status = status
    if status == "synced":
        pub.synced_price = synced_price
        pub.synced_stock = product.stock
        pub.rendered_preview = rendered_preview
        pub.synced_at = now_utc
    pub.last_error_code = error_code
    pub.last_error_message = error_message
    pub.updated_at = now_utc

    payload = {
        "title": product.title,
        "raw_price": product.price,
        "synced_price": synced_price,
        "stock": product.stock,
        "markup_percent": channel.markup_percent,
        "action": "sync",
    }
    log_entry = PublishLog(
        product_id=product.id,
        channel_id=channel.id,
        attempt_status="success" if status == "synced" else "failed",
        error_message=error_message,
        payload_snapshot=json.dumps(payload, ensure_ascii=False),
    )
    db.add(log_entry)

    db.commit()
    db.refresh(pub)
    return pub
