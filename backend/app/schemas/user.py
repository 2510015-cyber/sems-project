from typing import Optional
from sqlalchemy.orm import Session
from app.models.user import User, RefreshToken
from app.repositories.base import BaseRepository
from app.core.security import get_password_hash

class UserRepository(BaseRepository[User]):
    def get_by_email(self, db: Session, email: str) -> Optional[User]:
        return db.query(User).filter(User.email == email).first()

    def get_by_google_id(self, db: Session, google_id: str) -> Optional[User]:
        return db.query(User).filter(User.google_id == google_id).first()

    def create(self, db: Session, *, obj_in: any) -> User:
        db_obj = User(
            email=obj_in.email,
            hashed_password=get_password_hash(obj_in.password) if hasattr(obj_in, 'password') else None,
            full_name=obj_in.full_name,
            role=obj_in.role,
            google_id=getattr(obj_in, 'google_id', None),
            avatar_url=getattr(obj_in, 'avatar_url', None)
        )
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

user_repo = UserRepository(User)
