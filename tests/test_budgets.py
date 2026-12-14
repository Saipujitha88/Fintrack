from datetime import datetime, timedelta


def test_budget_progress_reflects_expense_transaction(auth_client):
    """Creating an expense updates the category budget's spent_amount and percentage_used."""
    cat_res = auth_client.post(
        "/categories/",
        json={"name": "Dining", "type": "expense"},
    )
    assert cat_res.status_code == 200
    cat_id = cat_res.json()["id"]

    now = datetime.utcnow()
    budget_res = auth_client.post(
        "/budgets/",
        json={
            "name": "Monthly Dining",
            "category_id": cat_id,
            "limit_amount": 1000.00,
            "period": "monthly",
            "start_date": (now - timedelta(days=1)).isoformat(),
            "end_date": (now + timedelta(days=29)).isoformat(),
            "alert_threshold": 80.0,
            "is_active": True,
        },
    )
    assert budget_res.status_code == 201
    budget_id = budget_res.json()["id"]

    txn_res = auth_client.post(
        "/transactions/",
        json={
            "date": now.isoformat(),
            "amount": 250.00,
            "description": "Dinner out",
            "merchant": "Bistro",
            "transaction_type": "expense",
            "category_id": cat_id,
        },
    )
    assert txn_res.status_code == 201

    progress_res = auth_client.get(f"/budgets/{budget_id}/progress")
    assert progress_res.status_code == 200
    progress = progress_res.json()
    assert float(progress["spent_amount"]) == 250.0
    assert abs(progress["percentage_used"] - 25.0) < 0.01
