import { useQuery } from "@tanstack/react-query";

import {
  fetchCategories,
  fetchGallery,
  fetchMenuItems,
  fetchRestaurant,
  fetchReviews,
} from "../api/services";

export function useRestaurant() {
  return useQuery({ queryKey: ["restaurant"], queryFn: fetchRestaurant, staleTime: 5 * 60_000 });
}

export function useCategories() {
  return useQuery({ queryKey: ["menu-categories"], queryFn: fetchCategories, staleTime: 5 * 60_000 });
}

export function useMenuItems(params: { category?: string; featured?: boolean; search?: string }) {
  return useQuery({
    queryKey: ["menu-items", params],
    queryFn: () => fetchMenuItems(params),
    staleTime: 60_000,
  });
}

export function useGallery(category?: string) {
  return useQuery({
    queryKey: ["gallery", category ?? "all"],
    queryFn: () => fetchGallery(category),
    staleTime: 5 * 60_000,
  });
}

export function useReviews() {
  return useQuery({ queryKey: ["reviews"], queryFn: fetchReviews, staleTime: 5 * 60_000 });
}
