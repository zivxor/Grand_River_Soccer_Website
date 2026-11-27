import Image from "next/image";
import Link from "next/link";
import { getDivisionPages, getDivisions, getLeagues, getPagesByCategory } from "@/lib/queries";

type NavLink = { label: string; href: string };
type NavItem = NavLink & { children?: NavLink[] };

export default async function Header() {
  const [divisions, leagues, policies, divisionPages] = await Promise.all([
    getDivisions(),
    getLeagues(),
    getPagesByCategory("policy"),
    getDivisionPages(),
  ]);

  // The menu is built from the database: add a league or policy page and it shows up here.
  const items: NavItem[] = [
    { label: "Home", href: "/" },
    {
      label: "About Us",
      href: "/about",
      children: [
        { label: "Mission & Values", href: "/about" },
        { label: "Meet the Team", href: "/about/team" },
        { label: "Contact Us", href: "/about/contact" },
      ],
    },
    ...divisions.map((d) => ({
      label: `${d.name} Division`,
      href: `/divisions/${d.slug}`,
      children: [
        ...leagues
          .filter((l) => l.division_id === d.id)
          .map((l) => ({ label: l.name, href: `/divisions/${d.slug}/${l.slug}` })),
        ...divisionPages
          .filter((p) => p.division_id === d.id)
          .map((p) => ({ label: p.title, href: `/divisions/${d.slug}/info/${p.slug}` })),
        { label: "Rules", href: `/divisions/${d.slug}/rules` },
        { label: "Submit Your Score", href: "/submit-score" },
      ],
    })),
    { label: "Register", href: "/register" },
    { label: "Tournaments", href: "/tournaments" },
    {
      label: "Policies & Guidelines",
      href: "/policies",
      children: policies.map((p) => ({ label: p.title, href: `/policies/${p.slug}` })),
    },
  ];

  return (
    <header>
      <div className="bg-brand-dark text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <Link href="/" className="flex items-center gap-3 leading-tight sm:gap-4">
            <Image
              src="/logo.png"
              alt="Grand River Soccer Club crest"
              width={432}
              height={366}
              priority
              className="h-14 w-auto shrink-0 sm:h-16"
            />
            <span>
              <span className="block font-display text-2xl uppercase tracking-wide sm:text-3xl">
                Grand River Soccer Club
              </span>
              <span className="block text-xs uppercase tracking-widest text-white/70 sm:text-sm">
                Get in the game at a field near you
              </span>
            </span>
          </Link>
          <Link href="/register" className="btn-accent hidden sm:inline-block">
            Register
          </Link>
        </div>
      </div>

      <nav className="sticky top-0 z-40 bg-brand text-white shadow">
        {/* Desktop: hover / keyboard-focus dropdowns, no JavaScript needed */}
        <ul className="mx-auto hidden max-w-6xl flex-wrap items-stretch px-4 lg:flex">
          {items.map((item) => (
            <li key={item.label} className="group relative">
              <Link
                href={item.href}
                className="flex items-center gap-1 px-3 py-3 font-medium hover:bg-brand-dark"
              >
                {item.label}
                {item.children?.length ? <span aria-hidden className="text-xs">▾</span> : null}
              </Link>
              {item.children?.length ? (
                <ul className="absolute left-0 top-full z-50 hidden min-w-60 rounded-b-md bg-white py-2 text-gray-800 shadow-lg group-focus-within:block group-hover:block">
                  {item.children.map((c) => (
                    <li key={c.href + c.label}>
                      <Link href={c.href} className="block px-4 py-2 hover:bg-brand-light">
                        {c.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>

        {/* Mobile: collapsible menu */}
        <details className="lg:hidden">
          <summary className="cursor-pointer list-none px-4 py-3 font-semibold">☰ Menu</summary>
          <ul className="border-t border-white/20 pb-2">
            {items.map((item) =>
              item.children?.length ? (
                <li key={item.label}>
                  <details>
                    <summary className="cursor-pointer px-4 py-2">{item.label}</summary>
                    <ul className="bg-brand-dark">
                      <li>
                        <Link href={item.href} className="block px-8 py-2">
                          Overview
                        </Link>
                      </li>
                      {item.children.map((c) => (
                        <li key={c.href + c.label}>
                          <Link href={c.href} className="block px-8 py-2">
                            {c.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              ) : (
                <li key={item.label}>
                  <Link href={item.href} className="block px-4 py-2">
                    {item.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </details>
      </nav>
    </header>
  );
}
