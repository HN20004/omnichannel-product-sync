import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base
from app.models import Product, Channel, ChannelPublication
from app.services.publish_service import publish_product_to_channels
from app.models import PublishLog

# ستاپ دیتابیس درون‌حافظه‌ای برای تست تمیز و مستقل
@pytest.fixture
def db_session():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(bind=engine)
    session = Session()
    try:
        yield session
    finally:
        session.close()

@pytest.fixture
def sample_channels(db_session):
    ch_web = Channel(
        id="channel_web",
        name="وب‌سایت اختصاصی",
        channel_type="website",
        markup_percent=0.0,
        min_description_length=10,
        is_active=True
    )
    ch_market = Channel(
        id="channel_marketplace",
        name="دیجی‌کالا",
        channel_type="marketplace",
        markup_percent=15.0, # ۱۵ درصد مارک‌آپ
        min_description_length=20,
        is_active=True
    )
    db_session.add_all([ch_web, ch_market])
    db_session.commit()
    return ch_web, ch_market


def test_publish_product_success(db_session, sample_channels):
    # محصول معتبر برای هر دو کانال
    product = Product(
        title="کفش ورزشی نایک",
        price=1000000,
        stock=10,
        description="توضیحات استاندارد و بسیار کامل برای محصول ورزشی"
    )
    db_session.add(product)
    db_session.commit()

    results = publish_product_to_channels(
        db=db_session,
        product_id=product.id,
        channel_ids=["channel_web", "channel_marketplace"]
    )

    assert len(results) == 2
    
    # کانال وب‌سایت: مارک‌آپ ۰٪ -> قیمت ۱,۰۰۰,۰۰۰
    pub_web = db_session.query(ChannelPublication).filter_by(
        product_id=product.id, channel_id="channel_web"
    ).first()
    assert pub_web is not None
    assert pub_web.status == "synced"
    assert pub_web.synced_price == 1000000

    # کانال مارکت‌پلیس: مارک‌آپ ۱۵٪ -> قیمت ۱,۱۵۰,۰۰۰
    pub_market = db_session.query(ChannelPublication).filter_by(
        product_id=product.id, channel_id="channel_marketplace"
    ).first()
    assert pub_market is not None
    assert pub_market.status == "synced"
    assert pub_market.synced_price == 1150000


def test_publish_product_validation_failure(db_session, sample_channels):
    # محصول با موجودی صفر (توی مارکت‌پلیس باید رد بشه ولی وب‌سایت قبول می‌کنه)
    product = Product(
        title="کفش ورزشی ناموجود",
        price=500000,
        stock=0,
        description="توضیحات محصول کامل و مناسب برای تست موجودی صفر"
    )
    db_session.add(product)
    db_session.commit()

    results = publish_product_to_channels(
        db=db_session,
        product_id=product.id,
        channel_ids=["channel_web", "channel_marketplace"]
    )

    # مارکت‌پلیس باید فیل شده باشه
    pub_market = db_session.query(ChannelPublication).filter_by(
        product_id=product.id, channel_id="channel_marketplace"
    ).first()
    assert pub_market is not None
    assert pub_market.status == "failed"
    assert pub_market.last_error_code == "ZERO_STOCK_NOT_ALLOWED"
    assert pub_market.last_error_message is not None

    # وب‌سایت با موجودی صفر همچنان synced می‌شود (فقط مارکت‌پلیس reacted می‌شود)
    pub_web = db_session.query(ChannelPublication).filter_by(
        product_id=product.id, channel_id="channel_web"
    ).first()
    assert pub_web is not None
    assert pub_web.status == "synced"


def test_publish_inactive_channel_and_duplicate_ids(db_session, sample_channels):
    """تست عدم انتشار در کانال غیرفعال و عدم پردازش مجدد شناسه‌های تکراری."""
    ch_web, ch_market = sample_channels
    ch_web.is_active = False
    db_session.commit()

    product = Product(
        title="کفش تنیس",
        price=800000,
        stock=5,
        description="توضیحات استاندارد و کافی برای انجام تست"
    )
    db_session.add(product)
    db_session.commit()

    # ارسال آیدی تکراری و آیدی کانال غیرفعال
    results = publish_product_to_channels(
        db=db_session,
        product_id=product.id,
        channel_ids=["channel_web", "channel_marketplace", "channel_marketplace"]
    )

    # کانال وب غیرفعال است نباید باشد؛ مارکت‌پلیس فقط یک‌بار باید بیاید
    assert len(results) == 1
    assert results[0].channel_id == "channel_marketplace"
    assert results[0].status == "synced"


def test_publish_decimal_markup_and_logging(db_session):
    """تست مارک‌آپ اعشاری، رندر پیش‌نمایش و ثبت لاگ در دیتابیس."""
    ch_discount = Channel(
        id="channel_discount",
        name="کانال تخفیف‌دار",
        channel_type="website",
        markup_percent=-12.5, # ۱۲.۵ درصد تخفیف
        min_description_length=5,
        is_active=True
    )
    db_session.add(ch_discount)
    db_session.commit()

    product = Product(
        title="پیراهن نخی",
        price=100000,
        stock=3,
        description="پیراهن بسیار خنک و تابستانی"
    )
    db_session.add(product)
    db_session.commit()

    results = publish_product_to_channels(
        db=db_session,
        product_id=product.id,
        channel_ids=["channel_discount"]
    )

    # 100,000 * (1 - 0.125) = 87,500
    assert results[0].synced_price == 87500
    assert results[0].rendered_preview is not None

    # بررسی ثبت لاگ در جدول PublishLog
    logs = db_session.query(PublishLog).filter_by(product_id=product.id).all()
    assert len(logs) == 1
    assert logs[0].attempt_status == "success"
    assert "87500" in logs[0].payload_snapshot

def test_publish_product_description_too_short(db_session, sample_channels):
    """تست اعتبارسنجی کوتاهی توضیحات محصول بر اساس حداقل طول تعریف‌شده در کانال."""
    # کانال مارکت‌پلیس دارای min_description_length=20 است
    product = Product(
        title="کفش ورزشی",
        price=300000,
        stock=5,
        description="خیلی کوتاه",  # کمتر از ۲۰ کاراکتر
    )
    db_session.add(product)
    db_session.commit()

    results = publish_product_to_channels(
        db=db_session,
        product_id=product.id,
        channel_ids=["channel_marketplace"],
    )

    pub = (
        db_session.query(ChannelPublication)
        .filter_by(product_id=product.id, channel_id="channel_marketplace")
        .first()
    )

    assert pub is not None
    assert pub.status == "failed"
    assert pub.last_error_code == "DESCRIPTION_TOO_SHORT"
    assert "حداقل طول توضیحات" in (pub.last_error_message or "")