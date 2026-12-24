from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import create_app


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    test_engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    test_session_local = sessionmaker(
        autocommit=False, autoflush=False, bind=test_engine
    )

    def override_get_db() -> Generator[Session, None, None]:
        db = test_session_local()
        try:
            yield db
        finally:
            db.close()

    application = create_app(
        database_engine=test_engine, initialize_database=False
    )
    application.dependency_overrides[get_db] = override_get_db
    with TestClient(application, follow_redirects=False) as test_client:
        yield test_client
    application.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def contact_payload(**overrides: str) -> dict[str, str]:
    payload = {
        "name": "Ada Lovelace",
        "phone_number": "+14155552671",
        "email": "ada@example.com",
        "address": "London",
    }
    payload.update(overrides)
    return payload


def user_payload(**overrides: str) -> dict[str, str]:
    payload = {
        "name": "Test User",
        "email": "user@example.com",
        "password": "password123",
    }
    payload.update(overrides)
    return payload


def auth_headers(client: TestClient, **overrides: str) -> dict[str, str]:
    response = client.post("/auth/register", json=user_payload(**overrides))
    assert response.status_code == 201
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_root_endpoint(client: TestClient) -> None:
    response = client.get("/")

    assert response.status_code == 200
    assert response.json() == {"message": "Phonebook API is running."}


def test_health_endpoint(client: TestClient) -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_register_and_login(client: TestClient) -> None:
    register = client.post("/auth/register", json=user_payload())
    assert register.status_code == 201
    assert register.json()["user"]["email"] == "user@example.com"
    assert register.json()["access_token"]

    login = client.post(
        "/auth/login",
        json={"email": "user@example.com", "password": "password123"},
    )
    assert login.status_code == 200
    assert login.json()["user"]["name"] == "Test User"

    me = client.get(
        "/auth/me", headers={"Authorization": f"Bearer {login.json()['access_token']}"}
    )
    assert me.status_code == 200
    assert me.json()["email"] == "user@example.com"


def test_current_user_matches_each_account_token(client: TestClient) -> None:
    first_register = client.post(
        "/auth/register",
        json=user_payload(name="First Account", email="first@example.com"),
    )
    second_register = client.post(
        "/auth/register",
        json=user_payload(name="Second Account", email="second@example.com"),
    )
    assert first_register.status_code == 201
    assert second_register.status_code == 201

    first_login = client.post(
        "/auth/login",
        json={"email": "first@example.com", "password": "password123"},
    )
    second_login = client.post(
        "/auth/login",
        json={"email": "second@example.com", "password": "password123"},
    )
    first_session = first_login.json()
    second_session = second_login.json()

    first_me = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {first_session['access_token']}"},
    )
    second_me = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {second_session['access_token']}"},
    )

    assert first_me.status_code == second_me.status_code == 200
    assert first_me.json()["id"] == first_session["user"]["id"]
    assert first_me.json()["email"] == "first@example.com"
    assert second_me.json()["id"] == second_session["user"]["id"]
    assert second_me.json()["email"] == "second@example.com"


def test_register_duplicate_email(client: TestClient) -> None:
    client.post("/auth/register", json=user_payload())
    response = client.post("/auth/register", json=user_payload(name="Other"))

    assert response.status_code == 400
    assert "email already exists" in response.json()["detail"]


def test_login_invalid_credentials(client: TestClient) -> None:
    client.post("/auth/register", json=user_payload())
    response = client.post(
        "/auth/login", json={"email": "user@example.com", "password": "wrongpass"}
    )

    assert response.status_code == 401


def test_contacts_require_auth(client: TestClient) -> None:
    response = client.get("/contacts")
    assert response.status_code == 401


def test_create_contact(client: TestClient) -> None:
    headers = auth_headers(client)
    response = client.post("/contacts", json=contact_payload(), headers=headers)

    assert response.status_code == 201
    assert response.json()["name"] == "Ada Lovelace"
    assert response.json()["phone_number"] == "+14155552671"
    assert response.json()["email"] == "ada@example.com"
    assert response.json()["id"] == 1
    assert response.json()["created_at"]


def test_retrieve_all_contacts(client: TestClient) -> None:
    headers = auth_headers(client)
    client.post("/contacts", json=contact_payload(), headers=headers)
    client.post(
        "/contacts",
        json=contact_payload(
            name="Grace Hopper",
            phone_number="+442071838750",
            email="grace@example.com",
        ),
        headers=headers,
    )

    response = client.get("/contacts", headers=headers)

    assert response.status_code == 200
    assert [contact["name"] for contact in response.json()] == [
        "Ada Lovelace",
        "Grace Hopper",
    ]


def test_retrieve_contact_by_id(client: TestClient) -> None:
    headers = auth_headers(client)
    created = client.post("/contacts", json=contact_payload(), headers=headers).json()

    response = client.get(f"/contacts/{created['id']}", headers=headers)

    assert response.status_code == 200
    assert response.json()["id"] == created["id"]


def test_update_contact_preserves_unprovided_fields(client: TestClient) -> None:
    headers = auth_headers(client)
    created = client.post("/contacts", json=contact_payload(), headers=headers).json()

    response = client.put(
        f"/contacts/{created['id']}", json={"name": "Augusta Ada King"}, headers=headers
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Augusta Ada King"
    assert response.json()["phone_number"] == "+14155552671"
    assert response.json()["email"] == "ada@example.com"


def test_delete_contact(client: TestClient) -> None:
    headers = auth_headers(client)
    created = client.post("/contacts", json=contact_payload(), headers=headers).json()

    response = client.delete(f"/contacts/{created['id']}", headers=headers)

    assert response.status_code == 204
    assert client.get(f"/contacts/{created['id']}", headers=headers).status_code == 404


def test_contact_not_found(client: TestClient) -> None:
    headers = auth_headers(client)
    response = client.get("/contacts/999", headers=headers)

    assert response.status_code == 404
    assert response.json() == {"detail": "Contact not found."}


def test_update_contact_not_found(client: TestClient) -> None:
    headers = auth_headers(client)
    response = client.put("/contacts/999", json={"name": "Nobody"}, headers=headers)

    assert response.status_code == 404
    assert response.json() == {"detail": "Contact not found."}


def test_delete_contact_not_found(client: TestClient) -> None:
    headers = auth_headers(client)
    response = client.delete("/contacts/999", headers=headers)

    assert response.status_code == 404
    assert response.json() == {"detail": "Contact not found."}


def test_update_with_no_fields(client: TestClient) -> None:
    headers = auth_headers(client)
    created = client.post("/contacts", json=contact_payload(), headers=headers).json()

    response = client.put(f"/contacts/{created['id']}", json={}, headers=headers)

    assert response.status_code == 422


def test_duplicate_phone_number(client: TestClient) -> None:
    headers = auth_headers(client)
    client.post("/contacts", json=contact_payload(), headers=headers)

    response = client.post(
        "/contacts",
        json=contact_payload(name="Duplicate", email="other@example.com"),
        headers=headers,
    )

    assert response.status_code == 400
    assert "phone number already exists" in response.json()["detail"]


def test_duplicate_email(client: TestClient) -> None:
    headers = auth_headers(client)
    client.post("/contacts", json=contact_payload(), headers=headers)

    response = client.post(
        "/contacts",
        json=contact_payload(name="Duplicate", phone_number="+442071838750"),
        headers=headers,
    )

    assert response.status_code == 400
    assert "email already exists" in response.json()["detail"]


def test_update_duplicate_phone_number(client: TestClient) -> None:
    headers = auth_headers(client)
    client.post("/contacts", json=contact_payload(), headers=headers)
    second = client.post(
        "/contacts",
        json=contact_payload(
            name="Grace Hopper",
            phone_number="+442071838750",
            email="grace@example.com",
        ),
        headers=headers,
    ).json()

    response = client.put(
        f"/contacts/{second['id']}", json={"phone_number": "+14155552671"}, headers=headers
    )

    assert response.status_code == 400
    assert "phone number already exists" in response.json()["detail"]


def test_update_duplicate_email(client: TestClient) -> None:
    headers = auth_headers(client)
    client.post("/contacts", json=contact_payload(), headers=headers)
    second = client.post(
        "/contacts",
        json=contact_payload(
            name="Grace Hopper",
            phone_number="+442071838750",
            email="grace@example.com",
        ),
        headers=headers,
    ).json()

    response = client.put(
        f"/contacts/{second['id']}", json={"email": "ada@example.com"}, headers=headers
    )

    assert response.status_code == 400
    assert "email already exists" in response.json()["detail"]


def test_invalid_email(client: TestClient) -> None:
    headers = auth_headers(client)
    response = client.post(
        "/contacts", json=contact_payload(email="not-an-email"), headers=headers
    )

    assert response.status_code == 422


def test_invalid_phone_number(client: TestClient) -> None:
    headers = auth_headers(client)
    response = client.post(
        "/contacts", json=contact_payload(phone_number="415-555-2671"), headers=headers
    )

    assert response.status_code == 422


def test_missing_required_fields(client: TestClient) -> None:
    headers = auth_headers(client)
    response = client.post("/contacts", json={"email": "ada@example.com"}, headers=headers)

    assert response.status_code == 422


def test_user_cannot_access_other_users_contacts(client: TestClient) -> None:
    headers_a = auth_headers(client, email="a@example.com")
    headers_b = auth_headers(client, email="b@example.com")
    created = client.post("/contacts", json=contact_payload(), headers=headers_a).json()

    response = client.get(f"/contacts/{created['id']}", headers=headers_b)
    assert response.status_code == 404
