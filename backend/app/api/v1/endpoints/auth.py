from datetime import timedelta
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.api import deps
from app.core.config import settings
from app.services.auth import auth_service
from app.repositories.user import user_repo
from app.schemas.user import Token, UserOut, UserCreate, LoginRequest

router = APIRouter()

@router.post("/login", response_model=Token)
def login(
    db: Session = Depends(deps.get_db),
    login_data: LoginRequest = None
) -> Any:
    user = auth_service.authenticate(
        db, email=login_data.email, password=login_data.password
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    return auth_service.create_tokens(db, user_id=user.id)

@router.post("/register", response_model=UserOut)
def register(
    db: Session = Depends(deps.get_db),
    user_in: UserCreate = None
) -> Any:
    user = user_repo.get_by_email(db, email=user_in.email)
    if user:
        raise HTTPException(
            status_code=400,
            detail="The user with this email already exists in the system.",
        )
    user = user_repo.create(db, obj_in=user_in)
    return user

@router.get("/me", response_model=UserOut)
def get_me(
    current_user: deps.User = Depends(deps.get_current_user),
) -> Any:
    return current_user

@router.post("/refresh", response_model=Token)
def refresh_token(
    db: Session = Depends(deps.get_db),
    refresh_token: str = None
) -> Any:
    # Logic to verify refresh token and issue new access token
    # For now, placeholder
    return {"access_token": "...", "refresh_token": "...", "token_type": "bearer"}
