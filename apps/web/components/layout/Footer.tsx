import Link from "next/link";

const FOOTER_LINKS = {
  Product: [
    { label: "Browse Tools", href: "/tools" },
    { label: "Categories", href: "/categories" },
    { label: "Compare", href: "/compare" },
    { label: "Blog", href: "/blog" },
  ],
  Resources: [
    { label: "Submit a Tool", href: "/submit" },
    { label: "Write a Review", href: "/tools" },
    { label: "API", href: "/api" },
  ],
  Company: [
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
  ],
};

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface-2/50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2 text-lg font-bold text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm">🤖</span>
              AI Tools
            </Link>
            <p className="mt-3 text-sm text-zinc-500 leading-relaxed">
              Discover, compare, and review the best AI tools for every workflow.
            </p>
          </div>
          {Object.entries(FOOTER_LINKS).map(([title, links]) => (
            <div key={title}>
              <h3 className="text-sm font-semibold text-zinc-300">{title}</h3>
              <ul className="mt-3 space-y-2">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-zinc-500 transition-colors hover:text-zinc-300">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 border-t border-border pt-6 text-center text-xs text-zinc-600">
          © {new Date().getFullYear()} AI Tools Directory. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
