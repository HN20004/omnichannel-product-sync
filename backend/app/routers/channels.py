from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Channel
from app.schemas import ChannelConfigUpdate, ChannelResponse

router = APIRouter(prefix="/api/channels", tags=["Channels"])


@router.patch("/{channel_id}", response_model=ChannelResponse)
def update_channel(
    channel_id: str,
    payload: ChannelConfigUpdate,
    db: Session = Depends(get_db),
):
    channel = db.query(Channel).filter(
        Channel.id == channel_id
    ).first()

    if channel is None:
        raise HTTPException(
            status_code=404,
            detail="Channel not found",
        )

    update_data = payload.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(channel, field, value)

    db.commit()
    db.refresh(channel)

    return channel