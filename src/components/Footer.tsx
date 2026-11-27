import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 bg-brand-dark text-white/80">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <p className="font-display text-xl uppercase text-white">Grand River Soccer Club</p>
          <p className="mt-2 text-sm">Adult indoor soccer for women, men and co-ed teams.</p>
        </div>
        <ul className="space-y-1 text-sm">
          <li><Link href="/register" className="hover:text-white">Register</Link></li>
          <li><Link href="/submit-score" className="hover:text-white">Submit a score</Link></li>
          <li><Link href="/tournaments" className="hover:text-white">Tournaments</Link></li>
        </ul>
        <ul className="space-y-1 text-sm">
          <li><Link href="/about/contact" className="hover:text-white">Contact us</Link></li>
          <li><Link href="/policies" className="hover:text-white">Policies & guidelines</Link></li>
          <li><Link href="/policies/faq" className="hover:text-white">F.A.Q</Link></li>
        </ul>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs">
        © {new Date().getFullYear()} Grand River Soccer Club
      </p>
    </footer>
  );
}
