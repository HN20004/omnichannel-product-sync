"""products.py - روتر مدیریت محصولات omnichannel."""

from __future__ import annotations

import io
import json
import pandas as pd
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
        .order_by(Product.created_at.desc())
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

COLUMN_ALIASES = {
    "title": [
        # English
        "title",
        "name",
        "product_name",
        "product title",
        "item",
        "item_name",
        "item name",
        "product",
        "goods",
        "goods_name",
        "subject",

        # فارسی
        "عنوان",
        "عنوان محصول",
        "نام",
        "نام محصول",
        "نام کالا",
        "اسم محصول",
        "اسم کالا",
        "نام اقلام",
        "نام جنس",
        "شرح کالا",
        "شرح محصول",
        "محصول",
        "کالا",
        "اقلام",
        "نام و عنوان محصول",
    ],

    "price": [
        # English
        "price",
        "product_price",
        "product price",
        "item_price",
        "item price",
        "cost",
        "amount",
        "unit_price",
        "unit price",
        "sale_price",
        "sale price",
        "selling_price",
        "selling price",
        "retail_price",
        "retail price",
        "final_price",
        "final price",
        "base_price",
        "base price",
        "regular_price",
        "regular price",
        "price_irr",
        "price_irt",
        "price_rial",
        "price_toman",

        # فارسی - عمومی
        "قیمت",
        "قیمت محصول",
        "قیمت کالا",
        "قیمت جنس",
        "قیمت پایه",
        "قیمت اصلی",
        "قیمت نهایی",
        "قیمت فروش",
        "قیمت مصرف کننده",
        "قیمت مصرف‌کننده",
        "مبلغ",
        "مبلغ محصول",
        "مبلغ کالا",
        "مبلغ فروش",
        "بهای کالا",
        "بهای محصول",
        "ارزش کالا",
        "ارزش محصول",
        "نرخ",
        "نرخ فروش",

        # فارسی - ریال
        "قیمت ریال",
        "قیمت به ریال",
        "قیمت (ریال)",
        "قیمت ریالی",
        "مبلغ ریال",
        "مبلغ به ریال",
        "مبلغ (ریال)",
        "بهای ریالی",
        "قیمت تقریبی (ریال)"

        # فارسی - تومان
        "قیمت تومان",
        "قیمت به تومان",
        "قیمت (تومان)",
        "قیمت تومانی",
        "مبلغ تومان",
        "مبلغ به تومان",
        "مبلغ (تومان)",
        "مبلغ تومانی",
        "بهای تومانی",
        "قیمت تقریبی",
        "قیمت تقریبی (تومان)"
    ],

    "stock": [
        # English
        "stock",
        "quantity",
        "qty",
        "count",
        "inventory",
        "inventory_count",
        "inventory quantity",
        "available",
        "available_stock",
        "available stock",
        "available_quantity",
        "available quantity",
        "stock_quantity",
        "stock quantity",
        "product_quantity",
        "product quantity",
        "on_hand",
        "on hand",
        "units",
        "number",

        # فارسی
        "موجودی",
        "موجودی کالا",
        "موجودی محصول",
        "موجودی انبار",
        "موجودی فعلی",
        "موجودی قابل فروش",
        "تعداد",
        "تعداد کالا",
        "تعداد محصول",
        "تعداد موجود",
        "تعداد موجودی",
        "تعداد در انبار",
        "تعداد در دسترس",
        "تعداد قابل فروش",
        "تعداد قابل عرضه",
        "تعداد واحد",
        "شمار",
        "شمار کالا",
        "مانده",
        "مانده موجودی",
        "مانده انبار",
        "مقدار موجودی",
        "مقدار کالا",
        "مقدار محصول",
        "موجودی (تعداد)",
        "تعداد (موجودی)"
    ],

    "category": [
        # English
        "category",
        "categories",
        "cat",
        "group",
        "product_category",
        "product category",
        "category_name",
        "category name",
        "product_group",
        "product group",
        "type",
        "product_type",
        "product type",
        "classification",
        "department",

        # فارسی
        "دسته",
        "دسته بندی",
        "دسته‌بندی",
        "دسته بندی محصول",
        "دسته‌بندی محصول",
        "دسته کالا",
        "گروه",
        "گروه کالا",
        "گروه محصول",
        "گروه بندی",
        "گروه‌بندی",
        "طبقه",
        "طبقه بندی",
        "طبقه‌بندی",
        "نوع",
        "نوع محصول",
        "نوع کالا",
        "دپارتمان",
        "شاخه",
        "شاخه محصول",
    ],

    "description": [
        # English
        "description",
        "desc",
        "details",
        "detail",
        "product_description",
        "product description",
        "item_description",
        "item description",
        "long_description",
        "long description",
        "short_description",
        "short description",
        "specification",
        "specifications",
        "spec",
        "summary",
        "content",
        "notes",
        "note",

        # فارسی
        "توضیحات",
        "توضیح",
        "توضیحات محصول",
        "توضیحات کالا",
        "شرح",
        "شرح محصول",
        "شرح کالا",
        "مشخصات",
        "مشخصات محصول",
        "مشخصات کالا",
        "ویژگی ها",
        "ویژگی‌ها",
        "ویژگی محصول",
        "جزئیات",
        "جزئیات محصول",
        "جزئیات کالا",
        "معرفی محصول",
        "معرفی کالا",
        "خلاصه",
        "یادداشت",
        "یادداشت محصول",
        "محتوا",
        "ویژگی کلیدی"
    ],
}


def _normalize_row(raw_row: dict) -> dict:
    """تطبیق نام ستون‌های مختلف فارسی/انگلیسی به فیلدهای استاندارد."""
    clean_raw = {str(k).strip().lower(): v for k, v in raw_row.items() if k is not None}
    normalized = {}
    for target_field, aliases in COLUMN_ALIASES.items():
        for alias in aliases:
            if alias.lower() in clean_raw:
                val = clean_raw[alias.lower()]
                # در pandas مقادیر خالی NaN می‌شوند که باید به None تبدیل شوند
                normalized[target_field] = None if pd.isna(val) else val
                break
        else:
            normalized[target_field] = None
    return normalized


@router.post("/import")
@router.post("/import-csv")
def import_products(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """وارد کردن محصولات از فایل‌های Excel (xlsx, xls)، CSV، TSV و JSON."""
    filename = (file.filename or "").lower()
    raw_bytes = file.file.read()

    if not raw_bytes:
        raise HTTPException(status_code=400, detail="فایل ارسالی خالی است.")

    try:
        if filename.endswith((".xlsx", ".xls")):
            df = pd.read_excel(io.BytesIO(raw_bytes))
        elif filename.endswith(".csv"):
            # پشتیبانی از UTF-8 و فایل‌های خروجی اکسل فارسی (utf-8-sig / cp1256)
            try:
                df = pd.read_csv(io.BytesIO(raw_bytes), encoding="utf-8-sig")
            except UnicodeDecodeError:
                df = pd.read_csv(io.BytesIO(raw_bytes), encoding="cp1256")
        elif filename.endswith(".tsv"):
            df = pd.read_csv(io.BytesIO(raw_bytes), sep="\t", encoding="utf-8-sig")
        elif filename.endswith(".json"):
            data_json = json.loads(raw_bytes.decode("utf-8-sig"))
            # پشتیبانی از لیست مستقیم [...] یا شیء {"products": [...]}
            records = data_json.get("products", data_json) if isinstance(data_json, dict) else data_json
            df = pd.DataFrame(records)
        else:
            raise HTTPException(
                status_code=400,
                detail="فرمت فایل پشتیبانی نمی‌شود. فرمت‌های مجاز: xlsx, xls, csv, tsv, json",
            )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"خطا در خواندن فایل: {exc}")

    rows = df.to_dict(orient="records")
    imported_count = 0

    for idx, raw_row in enumerate(rows, start=2):  # سطر ۱ هدر است
        row = _normalize_row(raw_row)

        if not row["title"] or row["price"] is None:
            raise HTTPException(
                status_code=400,
                detail=f"ردیف {idx}: ستون‌های «عنوان» (title) و «قیمت» (price) الزامی هستند.",
            )

        try:
            # حذف ویرگول احتمالی از قیمت‌ها مثل 45,000,000
            clean_price = int(float(str(row["price"]).replace(",", "").strip()))
            clean_stock = (
                int(float(str(row["stock"]).replace(",", "").strip()))
                if row["stock"] is not None and str(row["stock"]).strip() != ""
                else 0
            )
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"ردیف {idx}: مقدار قیمت یا موجودی باید عدد معتبر باشد.",
            )

        product = Product(
            title=str(row["title"]).strip(),
            price=clean_price,
            stock=clean_stock,
            category=str(row["category"]).strip() if row["category"] else None,
            description=str(row["description"]).strip() if row["description"] else None,
        )
        db.add(product)
        imported_count += 1

    db.commit()

    return {
        "imported_count": imported_count,
        "message": f"{imported_count} محصول با موفقیت وارد شد.",
    }

