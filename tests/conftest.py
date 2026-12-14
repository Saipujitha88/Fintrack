import os
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.models.alert import Alert
from app.models.budget import Budget
from app.models.category import Category
from app.models.transaction import Transaction
from app.models.user import User
from main import app


def _get_test_database_url() -> str:
    """Resolve test DB URL from env, falling back to local SQLite to protect dev DB."""
    env_url = os.getenv("TEST_DATABASE_URL") or os.getenv("DATABASE_URL")
    if env_url and ("test" in env_url.lower() or os.getenv("CI")):
        return env_url
    return "sqlite:///./test_fintrack.db"


TEST_DATABASE_URL = _get_test_database_url()
IS_SQLITE = TEST_DATABASE_URL.startswith("sqlite")


@pytest.fixture(scope="session")
def test_engine():
    """Create the test database engine and schema once per test session."""
    connect_args = {"check_same_thread": False} if IS_SQLITE else {}
    engine = create_engine(TEST_DATABASE_URL, connect_args=connect_args, future=True)
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    if IS_SQLITE and os.path.exists("./test_fintrack.db"):
        os.remove("./test_fintrack.db")


@pytest.fixture(scope="function")
def db_session(test_engine):
    """Provide a clean SQLAlchemy session and wipe rows after each test."""
    TestingSessionLocal = sessionmaker(
        bind=test_engine, autoflush=False, autocommit=False, future=True
    )
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        for model in (Alert, Budget, Transaction, Category, User):
            session.query(model).delete()
        session.commit()
        session.close()


@pytest.fixture(scope="function")
def client(db_session):
    """Return a FastAPI TestClient wired to the isolated test DB session."""

    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    test_client = TestClient(app)
    yield test_client
    app.dependency_overrides.clear()


@pytest.fixture(scope="function")
def auth_client(client):
    """Register and log in a fresh user, returning an authenticated TestClient."""
    email = f"test_{uuid4().hex[:10]}@example.com"
    password = "TestPassword123!"
    reg_res = client.post(
        "/users/",
        json={
            "email": email,
            "full_name": "Test User",
            "is_active": True,
            "password": password,
        },
    )
    assert reg_res.status_code == 201, reg_res.text

    login_res = client.post(
        "/auth/login",
        json={"email": email, "password": password},
    )
    assert login_res.status_code == 200, login_res.text
    token = login_res.json()["access_token"]
    client.headers.update({"Authorization": f"Bearer {token}"})
    return client
