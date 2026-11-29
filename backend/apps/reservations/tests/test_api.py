from datetime import date, time

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.reservations.models import DiningTable, Reservation
from apps.restaurants.models import OpeningHours, Restaurant

FRIDAY = "2026-11-20"


@pytest.fixture
def client():
    return APIClient()


@pytest.fixture
def house(db):
    restaurant = Restaurant.objects.create(name="Maison Élégance", slug="maison-elegance")
    for weekday in range(7):
        OpeningHours.objects.create(
            restaurant=restaurant, weekday=weekday,
            open_time=time(18, 0), close_time=time(23, 0), is_closed=(weekday == 0),
        )
    DiningTable.objects.create(name="T2", capacity=2)
    return restaurant


@pytest.fixture
def staff(db):
    return get_user_model().objects.create_user(
        username="chef", password="test-pass-123", is_staff=True
    )


def payload(**overrides):
    data = {
        "customer_name": "API Guest", "email": "api@example.com",
        "phone": "+33 6 11 11 11 11", "date": FRIDAY, "time": "19:00", "guests": 2,
    }
    data.update(overrides)
    return data


@pytest.mark.django_db
class TestReservationAPI:
    def test_availability_endpoint(self, client, house):
        response = client.get("/api/v1/reservations/availability/", {"date": FRIDAY, "guests": 2})
        assert response.status_code == 200
        assert response.data["closed"] is False
        slot = next(s for s in response.data["slots"] if s["time"] == "19:00")
        assert slot["available"] is True

    def test_create_returns_confirmation_only_when_saved(self, client, house):
        response = client.post("/api/v1/reservations/", payload(), format="json")
        assert response.status_code == 201
        assert response.data["confirmation_code"].startswith("ME-")
        assert Reservation.objects.count() == 1

    def test_double_booking_conflict_is_409_and_saves_nothing(self, client, house):
        assert client.post("/api/v1/reservations/", payload(), format="json").status_code == 201
        response = client.post(
            "/api/v1/reservations/", payload(email="other@example.com"), format="json"
        )
        assert response.status_code == 409
        assert Reservation.objects.count() == 1

    def test_cancel_endpoint(self, client, house):
        created = client.post("/api/v1/reservations/", payload(), format="json").data
        response = client.post(
            "/api/v1/reservations/cancel/",
            {"confirmation_code": created["confirmation_code"], "email": "api@example.com"},
            format="json",
        )
        assert response.status_code == 200
        assert response.data["status"] == "cancelled"

    def test_staff_list_requires_staff(self, client, house, staff):
        client.post("/api/v1/reservations/", payload(), format="json")
        assert client.get("/api/v1/reservations/staff/").status_code in (401, 403)
        client.force_authenticate(staff)
        response = client.get("/api/v1/reservations/staff/")
        assert response.status_code == 200
        assert response.data["count"] == 1

    def test_staff_can_confirm_via_jwt(self, client, house, staff):
        created = client.post("/api/v1/reservations/", payload(), format="json").data
        token = client.post(
            "/api/v1/auth/token/", {"username": "chef", "password": "test-pass-123"},
            format="json",
        ).data["access"]
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        response = client.patch(
            f"/api/v1/reservations/staff/{created['id']}/",
            {"status": "confirmed"}, format="json",
        )
        assert response.status_code == 200
        assert response.data["status"] == "confirmed"

    def test_guest_cannot_read_other_reservations(self, client, house):
        client.post("/api/v1/reservations/", payload(), format="json")
        response = client.get("/api/v1/reservations/staff/")
        assert response.status_code in (401, 403)
