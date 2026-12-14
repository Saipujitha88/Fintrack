def test_category_crud_and_404_after_delete(auth_client):
    """Create, list, update, delete a category and verify 404 after deletion."""
    create_res = auth_client.post(
        "/categories/",
        json={"name": "Food & Dining", "type": "expense"},
    )
    assert create_res.status_code == 200
    cat_id = create_res.json()["id"]
    assert create_res.json()["name"] == "Food & Dining"

    list_res = auth_client.get("/categories/")
    assert list_res.status_code == 200
    assert any(c["id"] == cat_id for c in list_res.json())

    update_res = auth_client.put(
        f"/categories/{cat_id}",
        json={"name": "Restaurants"},
    )
    assert update_res.status_code == 200
    assert update_res.json()["name"] == "Restaurants"

    delete_res = auth_client.delete(f"/categories/{cat_id}")
    assert delete_res.status_code == 204

    reuse_update = auth_client.put(
        f"/categories/{cat_id}",
        json={"name": "Should Fail"},
    )
    assert reuse_update.status_code == 404

    reuse_delete = auth_client.delete(f"/categories/{cat_id}")
    assert reuse_delete.status_code == 404


def test_duplicate_category_rejected(auth_client):
    """Creating two categories with the same name and type returns 400."""
    payload = {"name": "Salary", "type": "income"}
    first = auth_client.post("/categories/", json=payload)
    assert first.status_code == 200

    second = auth_client.post("/categories/", json=payload)
    assert second.status_code == 400
