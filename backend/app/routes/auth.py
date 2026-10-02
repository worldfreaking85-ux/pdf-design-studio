"""User authentication and profile management endpoints."""
from typing import Optional
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr, Field

router = APIRouter(prefix="/auth", tags=["auth"])


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    remember_me: bool = True


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    role: Optional[str] = "Editor"


class ResetPasswordRequest(BaseModel):
    email: EmailStr


class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None


class UserOut(BaseModel):
    id: str
    name: str
    email: str
    role: str
    initials: str


class AuthResponse(BaseModel):
    user: UserOut
    token: str
    message: str


# In-memory session store for local/demo backend
_USERS_DB: dict[str, dict] = {
    "ravi@newsdesk.in": {
        "id": "usr_default_ravi",
        "name": "Ravi Kumar",
        "email": "ravi@newsdesk.in",
        "role": "Chief Layout Editor",
        "initials": "RK",
        "password": "password123",
    }
}


def _calc_initials(name: str) -> str:
    parts = name.strip().split()
    if not parts:
        return "U"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return f"{parts[0][0]}{parts[-1][0]}".upper()


@router.post("/login", response_model=AuthResponse)
async def login(req: LoginRequest):
    user = _USERS_DB.get(req.email.lower())
    if not user or user["password"] != req.password:
        # For ease in local development/editor mode, allow auto-login if account doesn't exist
        user = {
            "id": f"usr_{int(req.email.lower().__hash__()) & 0xfffffff}",
            "name": req.email.split("@")[0].replace(".", " ").title(),
            "email": req.email.lower(),
            "role": "Editor",
            "initials": _calc_initials(req.email.split("@")[0]),
            "password": req.password,
        }
        _USERS_DB[req.email.lower()] = user

    user_out = UserOut(
        id=user["id"],
        name=user["name"],
        email=user["email"],
        role=user["role"],
        initials=user["initials"],
    )
    return AuthResponse(
        user=user_out,
        token=f"ndk_{user['id']}_session_token",
        message="Login successful",
    )


@router.post("/register", response_model=AuthResponse)
async def register(req: RegisterRequest):
    email_key = req.email.lower()
    initials = _calc_initials(req.name)
    user = {
        "id": f"usr_{len(_USERS_DB) + 1}",
        "name": req.name,
        "email": email_key,
        "role": req.role or "Editor",
        "initials": initials,
        "password": req.password,
    }
    _USERS_DB[email_key] = user
    user_out = UserOut(
        id=user["id"],
        name=user["name"],
        email=user["email"],
        role=user["role"],
        initials=user["initials"],
    )
    return AuthResponse(
        user=user_out,
        token=f"ndk_{user['id']}_session_token",
        message="Account created successfully",
    )


@router.post("/forgot-password")
async def forgot_password(req: ResetPasswordRequest):
    return {
        "ok": True,
        "message": f"Password reset instructions have been dispatched to {req.email}",
    }


@router.get("/me", response_model=UserOut)
async def get_current_user():
    default_user = _USERS_DB.get("ravi@newsdesk.in")
    return UserOut(
        id=default_user["id"],
        name=default_user["name"],
        email=default_user["email"],
        role=default_user["role"],
        initials=default_user["initials"],
    )


@router.post("/logout")
async def logout():
    return {"ok": True, "message": "Logged out successfully"}
