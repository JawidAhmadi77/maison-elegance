from celery import shared_task
from django.conf import settings
from django.core.mail import send_mail


@shared_task
def send_reservation_email(reservation_id, kind):
    """Confirmation / cancellation email for a reservation.

    Locally Celery runs eagerly and the email backend is the console
    backend, so the message is printed to the server log rather than
    delivered. Production points EMAIL_BACKEND at SMTP and the same
    task sends for real.
    """
    from .models import Reservation

    reservation = Reservation.objects.select_related("table").get(id=reservation_id)
    when = f"{reservation.date:%A %d %B %Y} at {reservation.time:%H:%M}"
    if kind == "confirmation":
        subject = f"Maison Élégance — reservation received ({reservation.confirmation_code})"
        body = (
            f"Dear {reservation.customer_name},\n\n"
            f"We have received your reservation for {reservation.guests} "
            f"guest(s) on {when}.\n"
            f"Your confirmation code is {reservation.confirmation_code}. "
            "Please keep it safe — you will need it to change or cancel.\n\n"
            "We look forward to welcoming you.\nMaison Élégance"
        )
    else:
        subject = f"Maison Élégance — reservation cancelled ({reservation.confirmation_code})"
        body = (
            f"Dear {reservation.customer_name},\n\n"
            f"Your reservation on {when} has been cancelled.\n"
            "We hope to welcome you another time.\nMaison Élégance"
        )
    send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [reservation.email])
    return f"{kind} email queued for reservation {reservation.confirmation_code}"
