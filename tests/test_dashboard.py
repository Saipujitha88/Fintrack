from datetime import datetime, timedelta


def test_dashboard_endpoints_return_200(auth_client):
    """All core dashboard endpoints return 200 with expected top-level keys."""
    cat_res = auth_client.post(
        "/categories/",
        json={"name": "Utilities", "type": "expense"},
    )
    assert cat_res.status_code == 200
    cat_id = cat_res.json()["id"]

    now = datetime.utcnow()
    auth_client.post(
        "/budgets/",
        json={
            "name": "Utilities Budget",
            "category_id": cat_id,
            "limit_amount": 300.00,
            "period": "monthly",
            "start_date": (now - timedelta(days=1)).isoformat(),
            "end_date": (now + timedelta(days=29)).isoformat(),
            "alert_threshold": 80.0,
            "is_active": True,
        },
    )
    auth_client.post(
        "/transactions/",
        json={
            "date": now.isoformat(),
            "amount": 120.00,
            "description": "Electric bill",
            "merchant": "PowerCo",
            "transaction_type": "expense",
            "category_id": cat_id,
        },
    )

    overview_res = auth_client.get("/dashboard/overview")
    assert overview_res.status_code == 200
    assert "financial_summary" in overview_res.json()

    analytics_res = auth_client.get("/dashboard/spending-analytics")
    assert analytics_res.status_code == 200
    assert "category_breakdown" in analytics_res.json()

    budget_dash_res = auth_client.get("/dashboard/budget-dashboard")
    assert budget_dash_res.status_code == 200
    assert "budgets" in budget_dash_res.json()
