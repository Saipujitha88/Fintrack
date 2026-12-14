from datetime import datetime


def test_transaction_crud_lifecycle(auth_client):
    """Create, list, retrieve, update, and delete a transaction."""
    cat_res = auth_client.post(
        "/categories/",
        json={"name": "Groceries", "type": "expense"},
    )
    assert cat_res.status_code == 200
    cat_id = cat_res.json()["id"]

    create_res = auth_client.post(
        "/transactions/",
        json={
            "date": datetime.utcnow().isoformat(),
            "amount": 45.50,
            "description": "Weekly groceries",
            "merchant": "Fresh Mart",
            "transaction_type": "expense",
            "category_id": cat_id,
        },
    )
    assert create_res.status_code == 201
    txn_id = create_res.json()["id"]

    list_res = auth_client.get("/transactions/")
    assert list_res.status_code == 200
    assert any(t["id"] == txn_id for t in list_res.json())

    get_res = auth_client.get(f"/transactions/{txn_id}")
    assert get_res.status_code == 200
    assert get_res.json()["description"] == "Weekly groceries"

    update_res = auth_client.put(
        f"/transactions/{txn_id}",
        json={"description": "Updated groceries", "amount": 55.00},
    )
    assert update_res.status_code == 200
    assert update_res.json()["description"] == "Updated groceries"

    delete_res = auth_client.delete(f"/transactions/{txn_id}")
    assert delete_res.status_code == 204

    get_deleted = auth_client.get(f"/transactions/{txn_id}")
    assert get_deleted.status_code == 404


def test_monthly_trends_and_csv_template_routes(auth_client):
    """Regression test: static analytics/csv routes must resolve and return 200."""
    cat_res = auth_client.post(
        "/categories/",
        json={"name": "Transport", "type": "expense"},
    )
    assert cat_res.status_code == 200
    cat_id = cat_res.json()["id"]

    auth_client.post(
        "/transactions/",
        json={
            "date": datetime.utcnow().isoformat(),
            "amount": 150.00,
            "description": "Metro pass",
            "merchant": "Metro",
            "transaction_type": "expense",
            "category_id": cat_id,
        },
    )

    trends_res = auth_client.get("/transactions/analytics/monthly-trends")
    assert trends_res.status_code == 200
    assert isinstance(trends_res.json(), list)

    csv_res = auth_client.get("/transactions/csv-template")
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers.get("content-type", "")
    assert "date,amount,description" in csv_res.text
