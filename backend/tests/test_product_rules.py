import pytest
from app.services.product_rules import calculate_marketplace_price, prepare_messenger_post, validate_for_marketplace

def test_marketplace_price_calculation():
    # تست فرمول افزایش قیمت (مثلاً ۱۰ درصد مارکاپ روی ۱۰۰,۰۰۰ تومان)
    assert calculate_marketplace_price(100000, markup_percent=10) == 110000
    assert calculate_marketplace_price(250000, markup_percent=0) == 250000

def test_marketplace_validation_rules():
    # محصول معتبر
    valid_product = {"title": "کفش ورزشی", "price": 500000, "stock": 5, "description": "کفش سبک و مناسب پیاده‌روی طولانی"}
    is_valid, error = validate_for_marketplace(valid_product)
    assert is_valid is True
    assert error is None

  # موجودی صفر باید معتبر باشد (محصول ناموجود)
    zero_stock = {**valid_product, "stock": 0}
    is_valid, error = validate_for_marketplace(zero_stock)
    assert is_valid is True
    assert error is None
    
    # قانون خطا: موجودی منفی
    negative_stock = {**valid_product, "stock": -1}
    is_valid, error = validate_for_marketplace(negative_stock)
    assert is_valid is False
    assert error is not None

    # قانون خطا: توضیحات کوتاه (کمتر از ۱۰ کاراکتر)
    short_desc = {**valid_product, "description": "کوتاه"}
    is_valid, error = validate_for_marketplace(short_desc)
    assert is_valid is False
    assert "توضیحات" in error

def test_messenger_post_formatting():
    product = {"title": "ساعت هوشمند", "price": 1200000, "stock": 3, "category": "دیجیتال"}
    post = prepare_messenger_post(product)
    assert "ساعت هوشمند" in post
    assert "1,200,000" in post
    assert "#دیجیتال" in post
