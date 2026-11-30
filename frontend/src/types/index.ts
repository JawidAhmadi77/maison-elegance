export interface OpeningHours {
  weekday: number;
  weekday_label: string;
  open_time: string | null;
  close_time: string | null;
  is_closed: boolean;
}

export interface Restaurant {
  id: number;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  logo_text: string;
  cover_image: string;
  address: string;
  phone: string;
  email: string;
  social_links: Record<string, string>;
  opening_hours: OpeningHours[];
}

export interface MenuCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  image: string;
  display_order: number;
  is_active: boolean;
}

export interface MenuItem {
  id: number;
  category: number;
  category_name: string;
  category_slug: string;
  name: string;
  description: string;
  ingredients: string;
  allergens: string;
  allergen_list: string[];
  price: string;
  image: string;
  is_featured: boolean;
  is_available: boolean;
  display_order: number;
}

export interface GalleryImage {
  id: number;
  image: string;
  title: string;
  description: string;
  category: "food" | "interior" | "kitchen" | "atmosphere";
  category_label: string;
  display_order: number;
  is_active: boolean;
}

export interface Review {
  id: number;
  customer_name: string;
  rating: number;
  text: string;
  is_approved: boolean;
  created_at: string;
}

export interface Slot {
  time: string;
  available: boolean;
}

export interface Availability {
  date: string;
  guests: number;
  closed: boolean;
  slots: Slot[];
}

export interface Reservation {
  id: number;
  customer_name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  table: number | null;
  table_name: string | null;
  special_requests: string;
  status: string;
  confirmation_code: string;
  created_at: string;
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
