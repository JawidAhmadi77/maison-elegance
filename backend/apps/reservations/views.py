from datetime import datetime

import django_filters
from rest_framework import status, viewsets
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from drf_spectacular.utils import extend_schema
from rest_framework.views import APIView

from apps.core.permissions import IsStaffUser

from . import services
from .models import Reservation
from .serializers import (
    ReservationCancelSerializer,
    ReservationCreateSerializer,
    ReservationSerializer,
    StaffReservationSerializer,
)


@extend_schema(parameters=[], responses={200: None}, summary="Bookable slots for a date and party size")
class AvailabilityView(APIView):
    """GET /reservations/availability/?date=YYYY-MM-DD&guests=2

    Slots come straight from the opening-hours table; a slot is only
    marked available when a real table can take the party.
    """

    def get(self, request):
        raw_date = request.query_params.get("date")
        raw_guests = request.query_params.get("guests", "2")
        try:
            date_value = datetime.strptime(raw_date, "%Y-%m-%d").date()
            guests = int(raw_guests)
        except (TypeError, ValueError):
            return Response(
                {"detail": "Provide date as YYYY-MM-DD and guests as a number."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        hours = services.opening_hours_for(date_value)
        closed = hours is None or hours.is_closed
        return Response(
            {
                "date": date_value.isoformat(),
                "guests": guests,
                "closed": closed,
                "slots": [] if closed else services.availability_for_date(date_value, guests),
            }
        )


@extend_schema(request=ReservationCreateSerializer, responses={201: ReservationSerializer})
class ReservationCreateView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "reservation"

    def post(self, request):
        serializer = ReservationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            reservation = services.create_reservation(**serializer.validated_data)
        except services.BookingError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        # Only reached once the row is actually saved.
        return Response(
            ReservationSerializer(reservation).data, status=status.HTTP_201_CREATED
        )


@extend_schema(request=ReservationCancelSerializer, responses={200: ReservationSerializer})
class ReservationCancelView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "reservation"

    def post(self, request):
        serializer = ReservationCancelSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            reservation = services.cancel_reservation(**serializer.validated_data)
        except services.BookingError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(ReservationSerializer(reservation).data)


class StaffReservationFilter(django_filters.FilterSet):
    class Meta:
        model = Reservation
        fields = ["date", "status", "guests"]


class StaffReservationViewSet(viewsets.ModelViewSet):
    """The service-night view: staff list, filter, search and update
    statuses. Guests never see other people's reservations."""

    queryset = Reservation.objects.select_related("table")
    serializer_class = StaffReservationSerializer
    permission_classes = [IsStaffUser]
    filterset_class = StaffReservationFilter
    search_fields = ["customer_name", "email", "confirmation_code", "phone"]
    ordering_fields = ["date", "time", "created_at"]

    def get_serializer(self, *args, **kwargs):
        # Staff may change status (and table); guests' fields stay put.
        if self.action in ("partial_update", "update"):
            kwargs.setdefault("partial", True)
        return super().get_serializer(*args, **kwargs)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        allowed = {"status", "table"}
        data = {k: v for k, v in request.data.items() if k in allowed}
        serializer = self.get_serializer(instance, data=data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
