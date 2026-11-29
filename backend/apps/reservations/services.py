"""Reservation booking logic.

The rules that matter live here, not in the views, so the API and the
admin can never drift apart:

- a seating lasts SEATING_DURATION_MINUTES (2 hours by default);
- a table can never hold two blocking reservations that overlap;
- bookings only happen inside opening hours, on the half-hour grid;
- the smallest table that fits the party is assigned first.
"""
import secrets
import string
from datetime import datetime, time, timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.restaurants.models import OpeningHours, Restaurant

from .models import DiningTable, Reservation

SLOT_STEP_MINUTES = 30
_CODE_ALPHABET = string.ascii_uppercase + string.digits


class BookingError(Exception):
    """Raised when a reservation cannot be taken; message is guest-safe."""


def seating_window(date_value, start_time):
    start = datetime.combine(date_value, start_time)
    return start, start + timedelta(minutes=settings.SEATING_DURATION_MINUTES)


def opening_hours_for(date_value):
    restaurant = Restaurant.objects.first()
    if restaurant is None:
        return None
    return (
        OpeningHours.objects.filter(restaurant=restaurant, weekday=date_value.weekday())
        .first()
    )


def slot_times_for_date(date_value):
    """All bookable start times for a date, from the opening-hours table."""
    hours = opening_hours_for(date_value)
    if hours is None or hours.is_closed or not hours.open_time or not hours.close_time:
        return []
    open_dt = datetime.combine(date_value, hours.open_time)
    close_dt = datetime.combine(date_value, hours.close_time)
    last_start = close_dt - timedelta(minutes=settings.SEATING_DURATION_MINUTES)
    slots = []
    cursor = open_dt
    while cursor <= last_start:
        slots.append(cursor.time())
        cursor += timedelta(minutes=SLOT_STEP_MINUTES)
    return slots


def _overlaps(a_start, a_end, b_start, b_end):
    return a_start < b_end and b_start < a_end


def table_is_free(table, date_value, start_time):
    start, end = seating_window(date_value, start_time)
    clashes = Reservation.objects.filter(
        table=table, date=date_value, status__in=Reservation.BLOCKING_STATUSES
    )
    for existing in clashes:
        ex_start, ex_end = seating_window(existing.date, existing.time)
        if _overlaps(start, end, ex_start, ex_end):
            return False
    return True


def available_tables(date_value, start_time, guests):
    tables = DiningTable.objects.filter(is_active=True, capacity__gte=guests)
    return [t for t in tables if table_is_free(t, date_value, start_time)]


def availability_for_date(date_value, guests):
    slots = []
    for slot in slot_times_for_date(date_value):
        free = available_tables(date_value, slot, guests)
        slots.append({"time": slot.strftime("%H:%M"), "available": len(free) > 0})
    return slots


def _generate_code():
    while True:
        code = "ME-" + "".join(secrets.choice(_CODE_ALPHABET) for _ in range(6))
        if not Reservation.objects.filter(confirmation_code=code).exists():
            return code


@transaction.atomic
def create_reservation(*, customer_name, email, phone, date, time, guests,
                       special_requests=""):
    if date < timezone.localdate():
        raise BookingError("That date has already passed.")
    if guests < 1:
        raise BookingError("A reservation needs at least one guest.")
    if time not in slot_times_for_date(date):
        raise BookingError("That time is outside our seating hours.")

    biggest = DiningTable.objects.filter(is_active=True).order_by("-capacity").first()
    if biggest is None or guests > biggest.capacity:
        raise BookingError(
            "For parties larger than our biggest table, please contact us directly."
        )

    # Lock the candidate rows so two simultaneous requests cannot both
    # claim the last free table — the check below then runs against a
    # stable picture inside this transaction.
    candidates = list(
        DiningTable.objects.select_for_update()
        .filter(is_active=True, capacity__gte=guests)
        .order_by("capacity", "name")
    )
    chosen = next((t for t in candidates if table_is_free(t, date, time)), None)
    if chosen is None:
        raise BookingError("No table is free at that time. Please try another slot.")

    reservation = Reservation.objects.create(
        customer_name=customer_name,
        email=email,
        phone=phone,
        date=date,
        time=time,
        guests=guests,
        table=chosen,
        special_requests=special_requests,
        confirmation_code=_generate_code(),
    )

    from .tasks import send_reservation_email

    transaction.on_commit(
        lambda: send_reservation_email.delay(reservation.id, "confirmation")
    )
    return reservation


@transaction.atomic
def cancel_reservation(*, confirmation_code, email):
    try:
        reservation = Reservation.objects.select_for_update().get(
            confirmation_code=confirmation_code.strip().upper()
        )
    except Reservation.DoesNotExist:
        raise BookingError("We could not find that reservation.")
    if reservation.email.lower() != email.strip().lower():
        raise BookingError("That email does not match the reservation.")
    if reservation.status == Reservation.Status.CANCELLED:
        raise BookingError("That reservation is already cancelled.")
    if reservation.status not in Reservation.BLOCKING_STATUSES:
        raise BookingError("That reservation can no longer be cancelled online.")
    reservation.status = Reservation.Status.CANCELLED
    reservation.save(update_fields=["status", "updated_at"])

    from .tasks import send_reservation_email

    transaction.on_commit(
        lambda: send_reservation_email.delay(reservation.id, "cancellation")
    )
    return reservation
