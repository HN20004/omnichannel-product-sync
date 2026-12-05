"""schemas.py - اسکیماهای Pydantic v2 برای omnichannel product sync."""

from __future__ import annotations

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, StringConstraints,model_validator 
from typing import Annotated, List, Optional

NonEmptyStr = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class ProductBase(BaseModel):
    title: Optional[NonEmptyStr] = None
    price: Optional[int] = Field(default=None, gt=0)
    stock: Optional[int] = Field(default=None, ge=0)
    category: Optional[str] = None
    description: Optional[str] = None


    model_config = ConfigDict(from_attributes=True)


class ProductCreate(ProductBase):
    title: NonEmptyStr = Field(...)
    price: int = Field(..., gt=0)
    stock: int = Field(default=0, ge=0)


class ProductUpdate(ProductBase):
    pass  # همه فیلدها اختیاری برای PATCH/ویرایش


class ProductResponse(ProductBase):
    id: int
    title: str
    price: int
    stock: int
    has_channel_error: bool = False
    created_at: datetime
    updated_at: datetime
    publications: Optional[List[ChannelPublicationResponse]] = None
    @model_validator(mode="after")
    def set_channel_error(self):
        self.has_channel_error = any(
            item.status == "failed" for item in (self.publications or [])
        )
        return self



class ChannelBase(BaseModel):
    name: Optional[NonEmptyStr] = None
    channel_type: Optional[NonEmptyStr] = None
    markup_percent: Optional[float] = Field(default=None, ge=-100.0)
    min_description_length: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None

    model_config = ConfigDict(from_attributes=True)


class ChannelConfigUpdate(ChannelBase):
    pass


class ChannelResponse(ChannelBase):
    id: str
    name: str
    channel_type: str
    markup_percent: float
    min_description_length: int
    is_active: bool

class ChannelPublicationResponse(BaseModel):
    id: int
    product_id: int
    channel_id: str
    status: str
    synced_price: Optional[int] = None
    synced_stock: Optional[int] = None
    synced_at: Optional[datetime] = None
    last_error_code: Optional[str] = None
    last_error_message: Optional[str] = None
    rendered_preview: Optional[str] = None
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PublishLogResponse(BaseModel):
    id: int
    product_id: int
    channel_id: str
    attempt_status: str
    error_message: Optional[str] = None
    payload_snapshot: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class PublishRequest(BaseModel):
    channel_ids: list[NonEmptyStr] = Field(..., min_length=1)


