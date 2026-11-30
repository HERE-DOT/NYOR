"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/config/site";
import { cn } from "@/lib/cn";

export function isActive(pathname: string, href: string): boolean {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({
  items,
  onNavigate,
  className,
  linkClassName,
}: {
  items: readonly NavItem[];
  onNavigate?: () => void;
  className?: string;
  linkClassName?: string;
}) {
  const pathname = usePathname();

  return (
    <ul className={className}>
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "decoration-dorado text-sm font-medium tracking-[0.18em] uppercase decoration-2 underline-offset-[10px] hover:underline",
                active && "underline",
                linkClassName,
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Versión sin estado "activo" (no usa la ruta): se muestra mientras la ruta real llega,
 * necesaria en páginas con parámetros dinámicos (p. ej. /producto/[slug]).
 */
export function NavLinksStatic({
  items,
  className,
}: {
  items: readonly NavItem[];
  className?: string;
}) {
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="decoration-dorado text-sm font-medium tracking-[0.18em] uppercase decoration-2 underline-offset-[10px] hover:underline"
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
