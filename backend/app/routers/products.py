"""products.py - روتر مدیریت محصولات omnichannel."""

from __future__ import annotations

import csv
import io
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import ChannelPublication, Product
from app.schemas import ProductCreate, ProductResponse, ProductUpdate

router = APIRouter(prefix="/api/products", tags=["Products"])


@router.post(
    "/",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
):
    """ایجاد محصول جدید."""
    product = Product(**payload.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.get("/", response_model=List[ProductResponse])
def list_products(db: Session = Depends(get_db)):
    """دریافت لیست همه محصولات (با وضعیت‌های انتشار)."""
    return (
        db.query(Product)
        .options(selectinload(Product.publications))
        .all()
    )


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.patch("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
):
    """ویرایش فیلدهای ارسالی محصول.

    اگر قیمت یا موجودی تغییر کند، رکوردهای انتشار مرتبط علامت همگام‌سازی می‌گیرند.
    """
    product = db.query(Product).filter(Product.id == product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")

    update_data = payload.model_dump(exclude_unset=True)

    price_changed = (
        "price" in update_data and update_data["price"] != product.price
    )
    stock_changed = (
        "stock" in update_data and update_data["stock"] != product.stock
    )

    for field, value in update_data.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)

    if price_changed or stock_changed:
        pubs = (
            db.query(ChannelPublication)
            .filter(ChannelPublication.product_id == product.id)
            .all()
        )
        now = datetime.now(timezone.utc)
        for pub in pubs:
            pub.status = "out_of_sync"
            pub.updated_at = now
        db.commit()


    return product


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(product)
    db.commit()

@router.post("/import-csv")
def import_products_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """وارد کردن محصولات از فایل CSV."""
    content = file.file.read().decode("utf-8")
    reader = csv.DictReader(io.StringIO(content))

    imported_count = 0
    for row in reader:
        product = Product(
            title=row["title"],
            price=int(row["price"]),
            stock=int(row["stock"]) if row.get("stock") else 0,
            category=row.get("category") or None,
            description=row.get("description") or None,
        )
        db.add(product)
        imported_count += 1

    db.commit()

    return {
        "imported_count": imported_count,
        "message": f"{imported_count} محصول با موفقیت وارد شد.",
    }
