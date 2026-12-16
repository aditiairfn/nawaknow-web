"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

const QUICK_LINKS = [
  { href: "/categories/releases", label: "Releases" },
  { href: "/categories/gigs", label: "Gigs" },
  { href: "/categories/news", label: "News" },
];

export function HeaderSearch() {
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        !(document.activeElement as HTMLElement | null)?.isContentEditable
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "Escape" && focused) {
        inputRef.current?.blur();
        setFocused(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focused]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setFocused(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  return (
    <div ref={containerRef} className="relative flex-1">
      <form action="/search" method="GET" className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          ref={inputRef}
          type="search"
          name="q"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          placeholder="Search artists, releases, gigs..."
          className="h-10 rounded-none border-border bg-background pr-9 pl-9 text-sm focus-visible:border-primary"
          aria-label="Search artists, releases, and gigs"
        />
        {!focused && !query ? (
          <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 border border-border px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
            /
          </kbd>
        ) : null}
      </form>

      {focused ? (
        <div className="absolute top-full right-0 left-0 z-50 mt-1 border border-border bg-card p-3 shadow-lg">
          {query.trim() ? (
            <p className="text-xs text-muted-foreground">
              Tekan <span className="font-semibold text-foreground">Enter</span>{" "}
              untuk mencari{" "}
              <span className="font-semibold text-primary">“{query.trim()}”</span>
            </p>
          ) : (
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Jelajahi Rubrik
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setFocused(false)}
                    className="border border-border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
