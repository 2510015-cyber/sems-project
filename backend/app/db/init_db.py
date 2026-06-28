from sqlalchemy.orm import Session
from app.core.config import settings
from app.repositories.user import user_repo
from app.schemas.user import UserCreate
from app.models.user import UserRole

def init_db(db: Session) -> None:
    # Create superuser if it doesn't exist
    user = user_repo.get_by_email(db, email="admin@sems.com")
    if not user:
        user_in = UserCreate(
            email="admin@sems.com",
            password="adminpassword",
            full_name="Super Admin",
            role=UserRole.SUPER_ADMIN,
        )
        user_repo.create(db, obj_in=user_in)
