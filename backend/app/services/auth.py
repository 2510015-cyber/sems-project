from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.orm import Session
from jose import jwt
from app.core.config import settings
from app.core.security import verify_password, get_password_hash
from app.models.user import User, RefreshToken
from app.repositories.user import user_repo


class AuthService:
    def authenticate(self, db: Session, *, email: str, password: str) -> Optional[User]:
        user = user_repo.get_by_email(db, email=email)
        if not user:
            return None
        if not verify_password(password, user.hashed_password):
            return None
        return user
    
    def create_tokens(self, db: Session, *, user_id: int) -> dict:
        access_token = self._create_access_token(user_id)
        refresh_token = self._create_refresh_token(db, user_id)
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer"
        }
    
    def _create_access_token(self, user_id: int) -> str:
        expires_delta = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        return self._create_token({"sub": str(user_id)}, expires_delta)
    
    def _create_refresh_token(self, db: Session, user_id: int) -> str:
        expires_delta = timedelta(minutes=settings.REFRESH_TOKEN_EXPIRE_MINUTES)
        token = self._create_token({"sub": str(user_id), "type": "refresh"}, expires_delta)
        
        # Store refresh token in database
        expires_at = datetime.utcnow() + expires_delta
        refresh_token_obj = RefreshToken(
            user_id=user_id,
            token=token,
            expires_at=expires_at
        )
        db.add(refresh_token_obj)
        db.commit()
        
        return token
    
    def _create_token(self, data: dict, expires_delta: timedelta) -> str:
        to_encode = data.copy()
        expire = datetime.utcnow() + expires_delta
        to_encode.update({"exp": expire})
        encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
        return encoded_jwt


auth_service = AuthService()
