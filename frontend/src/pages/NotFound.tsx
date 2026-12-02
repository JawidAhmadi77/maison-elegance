import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-32 text-center">
      <p className="eyebrow">Maison Élégance</p>
      <p className="mt-6 font-serif text-[110px] leading-none text-gold">404</p>
      <h1 className="mt-4 font-serif text-4xl text-ivory">This table is not set.</h1>
      <p className="mt-4 max-w-md leading-relaxed text-warmgray">
        The page you are looking for is not on tonight's menu. Let us take
        you back to the dining room.
      </p>
      <div className="mt-10 flex flex-col gap-4 sm:flex-row">
        <Link to="/" className="btn-gold">Return Home</Link>
        <Link to="/reservations" className="btn-ghost">Reserve a Table</Link>
      </div>
    </main>
  );
}
