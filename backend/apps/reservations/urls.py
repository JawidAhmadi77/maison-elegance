from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    AvailabilityView,
    ReservationCancelView,
    ReservationCreateView,
    StaffReservationViewSet,
)

router = DefaultRouter()
router.register("staff", StaffReservationViewSet, basename="staff-reservation")

urlpatterns = [
    path("availability/", AvailabilityView.as_view(), name="reservation-availability"),
    path("", ReservationCreateView.as_view(), name="reservation-create"),
    path("cancel/", ReservationCancelView.as_view(), name="reservation-cancel"),
] + router.urls
