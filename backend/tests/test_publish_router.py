import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import Channel, ChannelPublication, Product

# دیتابیس تستی ایزوله
engine_test = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine_test)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_database():
    Base.metadata.create_all(bind=engine_test)
    app.dependency_overrides[get_db] = override_get_db
    yield
    Base.metadata.drop_all(bind=engine_test)
    app.dependency_overrides.clear()


@pytest.fixture
def client():
    return TestClient(app)


def test_publish_endpoint_success(client):
    # ۱. آماده‌سازی داده اولیه
    db = TestingSessionLocal()
    ch = Channel(
        id="ch_tg",
        name="تلگرام",
        channel_type="telegram",
        markup_percent=10.0,
        min_description_length=5,
        is_active=True,
    )
    product = Product(
        title="کفش کوهنوردی",
        price=1000000,
        stock=4,
        description="توضیحات استاندارد محصول مناسب کوه",
    )
    db.add_all([ch, product])
    db.commit()
    db.refresh(product)
    product_id = product.id
    db.close()

    # ۲. فراخوانی اندپوینت
    payload = {"channel_ids": ["ch_tg"]}
    response = client.post(f"/api/products/{product_id}/publish", json=payload)

    # ۳. اعتبارسنجی پاسخ
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["channel_id"] == "ch_tg"
    assert data[0]["status"] == "synced"
    assert data[0]["synced_price"] == 1100000


def test_publish_endpoint_product_not_found(client):
    payload = {"channel_ids": ["ch_tg"]}
    response = client.post("/api/products/9999/publish", json=payload)
    assert response.status_code == 404

def test_publish_empty_channel_ids_returns_422(client):
    response = client.post("/api/products/1/publish", json={"channel_ids": []})
    assert response.status_code == 422


def test_publish_inactive_channel_behavior(client):
    db = TestingSessionLocal()
    ch = Channel(
        id="ch_inactive",
        name="ایتا غیرفعال",
        channel_type="eitaa",
        markup_percent=0.0,
        min_description_length=0,
        is_active=False,
    )
    product = Product(
        title="کالای تستی",
        price=500000,
        stock=10,
        description="توضیحات استاندارد برای تست کانال غیرفعال",
    )
    db.add_all([ch, product])
    db.commit()
    db.refresh(product)
    product_id = product.id
    db.close()
    response = client.post(
        f"/api/products/{product_id}/publish",
        json={"channel_ids": ["ch_inactive"]},
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 0