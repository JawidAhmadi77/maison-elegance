from rest_framework import serializers

from .models import Reservation


class ReservationSerializer(serializers.ModelSerializer):
    table_name = serializers.CharField(source="table.name", read_only=True, default=None)

    class Meta:
        model = Reservation
        fields = [
            "id", "customer_name", "email", "phone", "date", "time", "guests",
            "table", "table_name", "special_requests", "status",
            "confirmation_code", "created_at",
        ]
        read_only_fields = ["id", "table", "status", "confirmation_code", "created_at"]


class ReservationCreateSerializer(serializers.Serializer):
    customer_name = serializers.CharField(max_length=120)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=40)
    date = serializers.DateField()
    time = serializers.TimeField()
    guests = serializers.IntegerField(min_value=1, max_value=50)
    special_requests = serializers.CharField(required=False, allow_blank=True, default="")


class ReservationCancelSerializer(serializers.Serializer):
    confirmation_code = serializers.CharField(max_length=12)
    email = serializers.EmailField()


class StaffReservationSerializer(ReservationSerializer):
    """Staff variant: status (and table) may be changed; the guest
    serializer keeps them read-only."""

    class Meta(ReservationSerializer.Meta):
        read_only_fields = ["id", "confirmation_code", "created_at"]
