from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Contact, User
from app.schemas import ContactCreate, ContactUpdate, UserCreate


class ContactConflictError(Exception):
    """Raised when a contact conflicts with an existing unique value."""


class UserConflictError(Exception):
    """Raised when a user conflicts with an existing unique value."""


def _contact_conflict_message(error: IntegrityError) -> str | None:
    original_error = error.orig
    constraint_name = getattr(
        getattr(original_error, "diag", None), "constraint_name", None
    )
    if constraint_name == "uq_contacts_owner_phone_number":
        return "A contact with this phone number already exists."
    if constraint_name == "uq_contacts_owner_email":
        return "A contact with this email already exists."

    message = str(original_error).lower()
    if "phone_number" in message:
        return "A contact with this phone number already exists."
    if "email" in message and "contacts" in message:
        return "A contact with this email already exists."
    return None


def _user_conflict_message(error: IntegrityError) -> str | None:
    original_error = error.orig
    constraint_name = getattr(
        getattr(original_error, "diag", None), "constraint_name", None
    )
    if constraint_name == "uq_users_email":
        return "An account with this email already exists."
    message = str(original_error).lower()
    if "users.email" in message or "uq_users_email" in message:
        return "An account with this email already exists."
    return None


def create_user(db: Session, user_data: UserCreate, hashed_password: str) -> User:
    user = User(
        name=user_data.name,
        email=user_data.email,
        hashed_password=hashed_password,
    )
    db.add(user)
    try:
        db.commit()
        db.refresh(user)
    except IntegrityError as error:
        db.rollback()
        message = _user_conflict_message(error)
        if message:
            raise UserConflictError(message) from error
        raise
    return user


def get_contacts(db: Session, owner_id: int) -> list[Contact]:
    statement = select(Contact).where(Contact.owner_id == owner_id).order_by(Contact.id)
    return list(db.scalars(statement).all())


def get_contact(db: Session, contact_id: int, owner_id: int) -> Contact | None:
    statement = select(Contact).where(
        Contact.id == contact_id, Contact.owner_id == owner_id
    )
    return db.scalar(statement)


def create_contact(db: Session, contact_data: ContactCreate, owner_id: int) -> Contact:
    contact = Contact(**contact_data.model_dump(), owner_id=owner_id)
    db.add(contact)
    try:
        db.commit()
        db.refresh(contact)
    except IntegrityError as error:
        db.rollback()
        message = _contact_conflict_message(error)
        if message:
            raise ContactConflictError(message) from error
        raise
    return contact


def update_contact(
    db: Session, contact_id: int, contact_data: ContactUpdate, owner_id: int
) -> Contact | None:
    contact = get_contact(db, contact_id, owner_id)
    if contact is None:
        return None

    for field, value in contact_data.model_dump(exclude_unset=True).items():
        setattr(contact, field, value)

    try:
        db.commit()
        db.refresh(contact)
    except IntegrityError as error:
        db.rollback()
        message = _contact_conflict_message(error)
        if message:
            raise ContactConflictError(message) from error
        raise
    return contact


def delete_contact(db: Session, contact_id: int, owner_id: int) -> bool:
    contact = get_contact(db, contact_id, owner_id)
    if contact is None:
        return False
    db.delete(contact)
    db.commit()
    return True
