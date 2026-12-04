"""sync_engine.py - موتور همگام‌سازی محصولات omnichannel.

ماژول این فایل توابعی برای محاسبه قیمت فروش در مارکت‌پلیس، اعتبارسنجی
محصول قبل از ثبت و فرمت‌بندی متن پست برای شبکه‌های میسنجر را فراهم می‌کند.
فقط از کتابخانهٔ استاندارد پایتون استفاده شده است.
"""

from __future__ import annotations

from typing import Any, Dict, Optional, Tuple


def calculate_marketplace_price(base_price: int, markup_percent: float = 0.0) -> int:
    """قیمت نهایی فروش در مارکت‌پلیس را با در نظر گرفتن درصد مارکاپ محاسبه می‌کند.

    Args:
        base_price: قیمت پایه محصول (تومان).
        markup_percent: درصد افزایش قیمت (مثلاً ۱۰ به معنای ۱۰٪).

    Returns:
        قیمت نهایی به صورت عدد صحیح (تومان).
    """
    if base_price < 0:
        raise ValueError("قیمت پایه نمی‌تواند منفی باشد")

    return int(round(base_price * (1.0 + markup_percent / 100.0)))


def validate_for_marketplace(
    product: Dict[str, Any],
    is_update: bool = False,
) -> Tuple[bool, Optional[str]]:
    """محصول را قبل از ثبت در مارکت‌پلیس اعتبارسنجی می‌کند.

    Args:
        product: دیکشنری حاوی کلیدهای ``title``, ``price``, ``stock``,
            ``description``.

    Returns:
        تاپلی ``(is_valid, error_message)``. اگر محصول معتبر باشد
        ``error_message`` برابر ``None`` است.
    """
    title = (product.get("title") or "").strip()
    if len(title) < 3:
        return False, "عنوان محصول معتبر نیست"

    price = product.get("price") or 0
    if price <= 0:
        return False, "قیمت محصول معتبر نیست"

    stock = product.get("stock")
    if stock is None or stock < 0:
        return False, "موجودی محصول معتبر نیست"
    if stock == 0 and not is_update:
        return False, "موجودی محصول صفر است و امکان انتشار اولیه در مارکت‌پلیس وجود ندارد"

    description = (product.get("description") or "").strip()
    if len(description) < 10:
        return False, "توضیحات محصول کوتاه است"

    return True, None


def prepare_messenger_post(product: Dict[str, Any]) -> str:
    """متن پست شبکه میسنجر را بر اساس محصول فرمت می‌کند.

    Args:
        product: دیکشنری حاوی کلیدهای ``title``, ``price``, ``stock``,
            ``category``.

    Returns:
        رشته متن پست آماده برای ارسال در شبکه‌های میسنجر.
    """
    title = product.get("title", "")
    price = product.get("price") or 0
    stock = product.get("stock") or 0
    category = product.get("category") or ""

    price_formatted = f"{price:,}"
    category_clean = category.strip().replace(" ", "_")

    stock_status = "موجود" if stock > 0 else "ناموجود"

    lines = [
        f"عنوان: {title}",
        f"قیمت: {price_formatted} تومان",
        f"موجودی: {stock} ({stock_status})",
    ]
    if category_clean:
        lines.append(f"دسته‌بندی: #{category_clean}")

    return "\n".join(lines)


def format_messenger_post(title: str, price: int, description: str = "") -> str:
    """قالب‌بندی استاندارد متن پست برای پیام‌رسان‌ها (بله، تلگرام و غیره)."""
    clean_title = (title or "").strip()
    clean_desc = (description or "").strip()
    lines = [clean_title, f"قیمت: {price:,} ریال"]
    if clean_desc:
        lines.append(clean_desc)
    return "\n".join(lines)
