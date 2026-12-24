from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app import auth, crud
from app.database import get_db
from app.models import User
from app.schemas import ContactCreate, ContactResponse, ContactUpdate

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("", response_model=list[ContactResponse])
def list_contacts(
    db: Session = Depends(get_db),
    current_user: User = Depends(auth.get_current_user),
) -> list[ContactResponse]:
    return crud.get_contacts(db, current_user.id)


@router.post(
    "", response_model=ContactResponse, status_code=status.HTTP_201_CREATED
)
def create_contact(
    contact_data: ContactCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(auth.get_current_user),
) -> ContactResponse:
    try:
        return crud.create_contact(db, contact_data, current_user.id)
    except crud.ContactConflictError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(error)
        ) from error


@router.get("/{contact_id}", response_model=ContactResponse)
def read_contact(
    contact_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(auth.get_current_user),
) -> ContactResponse:
    contact = crud.get_contact(db, contact_id, current_user.id)
    if contact is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Contact not found."
        )
    return contact


@router.put("/{contact_id}", response_model=ContactResponse)
def update_contact(
    contact_id: int,
    contact_data: ContactUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(auth.get_current_user),
) -> ContactResponse:
    try:
        contact = crud.update_contact(db, contact_id, contact_data, current_user.id)
    except crud.ContactConflictError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(error)
        ) from error
    if contact is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Contact not found."
        )
    return contact


@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(
    contact_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(auth.get_current_user),
) -> Response:
    if not crud.delete_contact(db, contact_id, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Contact not found."
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
