from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models import User, UserSettings
from schemas import UserSettingsUpdate, UserSettingsResponse
from auth import get_current_user
from crypto_utils import encrypt_key, decrypt_key

router = APIRouter(prefix="/api/settings", tags=["settings"])


def _get_or_create(uid: int, db: Session) -> UserSettings:
    s = db.query(UserSettings).filter(UserSettings.user_id == uid).first()
    if not s:
        s = UserSettings(user_id=uid)
        db.add(s)
        db.commit()
        db.refresh(s)
    return s


@router.get("/", response_model=UserSettingsResponse)
def get_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    s = _get_or_create(current_user.id, db)
    return UserSettingsResponse(
        ai_provider=s.ai_provider,
        ai_base_url=s.ai_base_url,
        ai_model=s.ai_model,
        ai_api_key=decrypt_key(s.ai_api_key),
    )


@router.put("/", response_model=UserSettingsResponse)
def update_settings(
    data: UserSettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    s = _get_or_create(current_user.id, db)
    if data.ai_provider is not None:
        s.ai_provider = data.ai_provider
    if data.ai_base_url is not None:
        s.ai_base_url = data.ai_base_url
    if data.ai_model is not None:
        s.ai_model = data.ai_model
    if data.ai_api_key is not None:
        s.ai_api_key = encrypt_key(data.ai_api_key)
    db.commit()
    db.refresh(s)
    return UserSettingsResponse(
        ai_provider=s.ai_provider,
        ai_base_url=s.ai_base_url,
        ai_model=s.ai_model,
        ai_api_key=decrypt_key(s.ai_api_key),
    )
