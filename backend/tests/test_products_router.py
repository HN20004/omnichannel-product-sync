import io
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import Channel, ChannelPublication, Product

# دیتابیس ایزوله برای تست
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def setup_database():
    Base.metadata.create_all(bind=engine)
    app.dependency_overrides[get_db] = override_get_db
    yield
    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.clear()


@pytest.fixture
def client():
    return TestClient(app)


def test_create_product(client):
    payload = {
        "title": "گوشی موبایل تست",
        "price": 15000000,
        "stock": 5,
        "category": "الکترونیک",
        "description": "توضیحات کامل برای تست ساخت محصول"
    }
    response = client.post("/api/products", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == payload["title"]
    assert data["id"] is not None


def test_list_products(client):
    client.post("/api/products", json={
        "title": "محصول ۱", "price": 1000, "stock": 2, "category": "عمومی", "description": "توضیح محصول ۱"
    })
    client.post("/api/products", json={
        "title": "محصول ۲", "price": 2000, "stock": 3, "category": "عمومی", "description": "توضیح محصول ۲"
    })

    response = client.get("/api/products")
    assert response.status_code == 200
    assert len(response.json()) == 2


def test_update_product_price_or_stock_marks_sync_needed(client):
    # ۰. ایجاد کانال اولیه برای مجاز بودن انتشار
    db_setup = TestingSessionLocal()
    ch = Channel(
        id="telegram",
        name="تلگرام تست",
        channel_type="telegram",
        markup_percent=0.0,
        min_description_length=1,
        is_active=True,
    )
    db_setup.add(ch)
    db_setup.commit()
    db_setup.close()

    # ۱. ایجاد محصول
    res = client.post("/api/products", json={
        "title": "محصول سینک", "price": 10000, "stock": 10, "category": "عمومی", "description": "توضیح کامل محصول"
    })
    p_id = res.json()["id"]


    # ۲. انتشار در کانال برای ایجاد رکورد اولیه انتشار
    pub_res = client.post(f"/api/products/{p_id}/publish", json={"channel_ids": ["telegram"]})
    assert pub_res.status_code == 200
    assert len(pub_res.json()) > 0, f"انتشار انجام نشد: {pub_res.json()}"

    # ۳. ویرایش قیمت
    patch_res = client.patch(f"/api/products/{p_id}", json={"price": 12000})
    assert patch_res.status_code == 200
    assert patch_res.json()["price"] == 12000

    # ۴. تایید تغییر وضعیت کانال به out_of_sync در دیتابیس
    db = TestingSessionLocal()
    try:
        pub = db.query(ChannelPublication).filter(ChannelPublication.product_id == p_id).first()
        assert pub is not None
        assert pub.status == "out_of_sync"
    finally:
        db.close()


def test_update_product_not_found(client):
    response = client.patch("/api/products/9999", json={"price": 5000})
    assert response.status_code == 404



def test_import_products_csv(client):
    csv_content = (
        "title,price,stock,category,description\n"
        "لپ تاپ تست,45000000,3,دیجیتال,توضیحات لپ تاپ برای تست مارکت پلیس\n"
        "ماوس بیسیم,500000,15,لوازم جانبی,ماوس ارگونومیک با باتری قوی"
    )
    file = io.BytesIO(csv_content.encode("utf-8"))
    response = client.post(
        "/api/products/import-csv",
        files={"file": ("products.csv", file, "text/csv")}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["imported_count"] == 2

    # بررسی اینکه در لیست هم اضافه شده باشند
    list_res = client.get("/api/products")
    assert len(list_res.json()) == 2
