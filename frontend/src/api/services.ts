import type {
  Availability,
  GalleryImage,
  MenuCategory,
  MenuItem,
  Paginated,
  Reservation,
  Restaurant,
  Review,
} from "../types";
import { api } from "./client";

// Public read endpoints -------------------------------------------------

export async function fetchRestaurant(): Promise<Restaurant> {
  const { data } = await api.get<Restaurant>("restaurant/");
  return data;
}

export async function fetchCategories(): Promise<MenuCategory[]> {
  const { data } = await api.get<Paginated<MenuCategory>>("menu/categories/", {
    params: { page_size: 50 },
  });
  return data.results;
}

export async function fetchMenuItems(params: {
  category?: string;
  featured?: boolean;
  search?: string;
}): Promise<MenuItem[]> {
  const { data } = await api.get<Paginated<MenuItem>>("menu/items/", {
    params: { ...params, page_size: 100 },
  });
  return data.results;
}

export async function fetchGallery(category?: string): Promise<GalleryImage[]> {
  const { data } = await api.get<Paginated<GalleryImage>>("gallery/", {
    params: { page_size: 100, ...(category ? { category } : {}) },
  });
  return data.results;
}

export async function fetchReviews(): Promise<Review[]> {
  const { data } = await api.get<Paginated<Review>>("reviews/", {
    params: { page_size: 20 },
  });
  return data.results;
}

// Reservations ---------------------------------------------------------

export async function fetchAvailability(
  date: string,
  guests: number,
): Promise<Availability> {
  const { data } = await api.get<Availability>("reservations/availability/", {
    params: { date, guests },
  });
  return data;
}

export interface ReservationPayload {
  customer_name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  special_requests?: string;
}

export async function createReservation(
  payload: ReservationPayload,
): Promise<Reservation> {
  const { data } = await api.post<Reservation>("reservations/", payload);
  return data;
}

export async function cancelReservation(
  confirmationCode: string,
  email: string,
): Promise<Reservation> {
  const { data } = await api.post<Reservation>("reservations/cancel/", {
    confirmation_code: confirmationCode,
    email,
  });
  return data;
}

// Forms ----------------------------------------------------------------

export async function sendContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  await api.post("contact/", payload);
}

export async function subscribeNewsletter(email: string): Promise<void> {
  await api.post("contact/newsletter/", { email });
}
