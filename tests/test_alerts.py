from datetime import datetime, timedelta


def test_budget_threshold_alert_created_on_expense(auth_client):
    """An expense crossing a budget's alert_threshold automatically creates an alert."""
    cat_res = auth_client.post(
        "/categories/",
        json={"name": "Shopping", "type": "expense"},
    )
    assert cat_res.status_code == 200
    cat_id = cat_res.json()["id"]

    now = datetime.utcnow()
    budget_res = auth_client.post(
        "/budgets/",
        json={
            "name": "Shopping Budget",
            "category_id": cat_id,
            "limit_amount": 500.00,
            "period": "monthly",
            "start_date": (now - timedelta(days=1)).isoformat(),
            "end_date": (now + timedelta(days=29)).isoformat(),
            "alert_threshold": 80.0,
            "is_active": True,
        },
    )
    assert budget_res.status_code == 201

    txn_res = auth_client.post(
        "/transactions/",
        json={
            "date": now.isoformat(),
            "amount": 450.00,
            "description": "New jacket",
            "merchant": "Mall",
            "transaction_type": "expense",
            "category_id": cat_id,
        },
    )
    assert txn_res.status_code == 201

    alerts_res = auth_client.get("/alerts/")
    assert alerts_res.status_code == 200
    alerts = alerts_res.json()
    assert len(alerts) >= 1
    assert any(a["alert_type"] in ("budget_warning", "budget_exceeded") for a in alerts)


def test_alert_insights_endpoint_returns_200(auth_client):
    """Regression test: GET /alerts/insights resolves properly and returns 200."""
    res = auth_client.get("/alerts/insights")
    assert res.status_code == 200
    body = res.json()
    assert "insights" in body
    assert "insights_count" in body
