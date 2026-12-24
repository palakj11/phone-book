import re
from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    model_validator,
)

PHONE_NUMBER_PATTERN = re.compile(r"^\+[1-9]\d{1,14}$")


def validate_phone_number(value: str) -> str:
    phone_number = value.strip()
    if not PHONE_NUMBER_PATTERN.fullmatch(phone_number):
        raise ValueError(
            "Phone number must use international E.164 format, such as +14155552671."
        )
    return phone_number


class ContactCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    phone_number: str = Field(min_length=1, max_length=20)
    email: EmailStr | None = Field(default=None, max_length=255)
    address: str | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        name = value.strip()
        if not name:
            raise ValueError("Name cannot be empty.")
        return name

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        return validate_phone_number(value)


class ContactUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=255)
    phone_number: str | None = Field(default=None, max_length=20)
    email: EmailStr | None = Field(default=None, max_length=255)
    address: str | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str:
        if value is None:
            raise ValueError("Name cannot be null.")
        name = value.strip()
        if not name:
            raise ValueError("Name cannot be empty.")
        return name

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, value: str | None) -> str:
        if value is None:
            raise ValueError("Phone number cannot be null.")
        return validate_phone_number(value)

    @model_validator(mode="after")
    def require_at_least_one_field(self) -> "ContactUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided.")
        return self


class ContactResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    phone_number: str
    email: EmailStr | None
    address: str | None
    created_at: datetime


class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        name = value.strip()
        if not name:
            raise ValueError("Name cannot be empty.")
        return name


class UserLogin(BaseModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
