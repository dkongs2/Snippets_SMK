"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

const navItems = [
  { href: "/calendar", label: "Calendar" },
  { href: "/events", label: "Events" },
  { href: "/creators", label: "Creators" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="w-56 bg-white border-r border-gray-200 min-h-screen p-4 flex flex-col">
      <h1 className="text-lg font-bold mb-6 px-2">Local Events</h1>
      <ul className="space-y-1 flex-1">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`block px-3 py-2 rounded-md text-sm font-medium ${
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <button
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 text-left"
      >
        Sign out
      </button>
    </nav>
  );
}
