def test_register_and_login_success(client):
    """Registering a user and logging in with valid credentials returns a JWT token."""
    reg_res = client.post(
        "/users/",
        json={
            "email": "alice@example.com",
            "full_name": "Alice",
            "is_active": True,
            "password": "StrongPassword123!",
        },
    )
    assert reg_res.status_code == 201
    assert reg_res.json()["email"] == "alice@example.com"

    login_res = client.post(
        "/auth/login",
        json={"email": "alice@example.com", "password": "StrongPassword123!"},
    )
    assert login_res.status_code == 200
    body = login_res.json()
    assert "access_token" in body
    assert body["token_type"] == "bearer"


def test_login_wrong_password_returns_401(client):
    """Logging in with an incorrect password returns HTTP 401."""
    client.post(
        "/users/",
        json={
            "email": "bob@example.com",
            "full_name": "Bob",
            "is_active": True,
            "password": "CorrectPassword123!",
        },
    )

    login_res = client.post(
        "/auth/login",
        json={"email": "bob@example.com", "password": "WrongPassword!"},
    )
    assert login_res.status_code == 401


def test_get_current_user_requires_valid_token(auth_client):
    """Authenticated client can retrieve its own profile via /users/me."""
    res = auth_client.get("/users/me")
    assert res.status_code == 200
    assert res.json()["full_name"] == "Test User"
