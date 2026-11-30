import axios from "axios";

// Single Axios instance for the whole app. The base URL comes from the
// environment (see .env.example) — never hardcode a production host.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1/",
  headers: { "Content-Type": "application/json" },
});

// Pull a human-readable message out of a DRF error response.
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { detail?: string } | undefined;
    if (data?.detail) return data.detail;
    if (error.code === "ERR_NETWORK") {
      return "We could not reach the restaurant's system. Please try again in a moment.";
    }
  }
  return fallback;
}
