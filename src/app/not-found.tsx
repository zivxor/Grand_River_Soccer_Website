import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-5xl uppercase text-brand-dark">Offside!</h1>
      <p className="mt-4 text-gray-600">We couldn&apos;t find that page.</p>
      <Link href="/" className="btn mt-8">Back to home</Link>
    </div>
  );
}
