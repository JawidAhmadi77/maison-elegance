from datetime import date, time

import pytest
from django.contrib.auth import get_user_model

from apps.reservations import services
from apps.reservations.models import DiningTable, Reservation
from apps.restaurants.models import OpeningHours, Restaurant

FRIDAY = date(2026, 11, 20)
MONDAY = date(2026, 11, 23)


@pytest.fixture
def house(db):
    restaurant = Restaurant.objects.create(name="Maison Élégance", slug="maison-elegance")
    for weekday in range(7):
        OpeningHours.objects.create(
            restaurant=restaurant, weekday=weekday,
            open_time=time(18, 0), close_time=time(23, 0),
            is_closed=(weekday == 0),
        )
    DiningTable.objects.create(name="T2", capacity=2)
    DiningTable.objects.create(name="T4", capacity=4)
    return restaurant


def book(**overrides):
    payload = dict(
        customer_name="Test Guest", email="guest@example.com", phone="+33 6 00 00 00 00",
        date=FRIDAY, time=time(19, 0), guests=2,
    )
    payload.update(overrides)
    return services.create_reservation(**payload)


@pytest.mark.django_db
class TestSlots:
    def test_monday_is_closed(self, house):
        assert services.slot_times_for_date(MONDAY) == []

    def test_slots_stop_two_hours_before_close(self, house):
        slots = services.slot_times_for_date(FRIDAY)
        assert slots[0] == time(18, 0)
        assert slots[-1] == time(21, 0)  # 23:00 close, 2h seating

    def test_availability_reports_open_slots(self, house):
        result = services.availability_for_date(FRIDAY, guests=2)
        assert all(slot["available"] for slot in result)


@pytest.mark.django_db
class TestBookingRules:
    def test_booking_assigns_smallest_fitting_table(self, house):
        reservation = book()
        assert reservation.table.name == "T2"
        assert reservation.confirmation_code.startswith("ME-")
        assert reservation.status == Reservation.Status.PENDING

    def test_same_table_same_time_conflicts(self, house):
        book()
        second = book(customer_name="Second Guest", email="two@example.com")
        # T2 is taken at 19:00, so the second party of 2 lands on T4.
        assert second.table.name == "T4"
        with pytest.raises(services.BookingError):
            book(customer_name="Third Guest", email="three@example.com")

    def test_partial_overlap_conflicts(self, house):
        book(time=time(19, 0))
        with pytest.raises(services.BookingError):
            # 20:00 start overlaps the 19:00–21:00 seating on both tables
            # once T4 is also taken — book T4 first via a party of 4.
            book(guests=4, time=time(19, 0))
            book(time=time(20, 0))

    def test_back_to_back_is_allowed(self, house):
        book(time=time(19, 0))
        follow_up = book(time=time(21, 0), email="late@example.com")
        assert follow_up.table.name == "T2"

    def test_party_larger_than_biggest_table_rejected(self, house):
        with pytest.raises(services.BookingError):
            book(guests=12)

    def test_past_date_rejected(self, house):
        with pytest.raises(services.BookingError):
            book(date=date(2020, 1, 3))

    def test_outside_hours_rejected(self, house):
        with pytest.raises(services.BookingError):
            book(time=time(15, 0))

    def test_cancelled_table_frees_up(self, house):
        reservation = book()
        book(email="two@example.com")  # fills T4
        services.cancel_reservation(
            confirmation_code=reservation.confirmation_code, email="guest@example.com"
        )
        third = book(email="three@example.com")
        assert third.table.name == "T2"

    def test_cancel_with_wrong_email_fails(self, house):
        reservation = book()
        with pytest.raises(services.BookingError):
            services.cancel_reservation(
                confirmation_code=reservation.confirmation_code,
                email="someone-else@example.com",
            )
        reservation.refresh_from_db()
        assert reservation.status == Reservation.Status.PENDING
