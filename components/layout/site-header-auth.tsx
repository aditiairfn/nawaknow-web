"use client";

import Link from "next/link";
import { LogOut, User } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

type SiteHeaderAuthProps = {
  variant?: "header" | "footer";
};

export function SiteHeaderAuth({ variant = "header" }: SiteHeaderAuthProps) {
  const { isReady, isLoggedIn, isAdmin, isAuthor, user, logout } = useAuth();

  if (variant === "footer") {
    if (!isReady) {
      return <span className="inline-flex min-h-[44px] items-center text-xs text-muted-foreground sm:min-h-0">···</span>;
    }

    if (isLoggedIn && user) {
      const canStudio = isAdmin || isAuthor;
      return (
        <span className="inline-flex items-center gap-3">
          {canStudio ? (
            <Link
              href="/studio"
              className="inline-flex min-h-[44px] items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:underline sm:min-h-0"
            >
              Studio
            </Link>
          ) : null}
          <button
            type="button"
            title={`Keluar dari akun (${user.name})`}
            onClick={async () => {
              await logout();
              window.location.href = "/";
            }}
            className="inline-flex min-h-[44px] items-center text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline sm:min-h-0"
          >
            Keluar
          </button>
        </span>
      );
    }

    return (
      <Link
        href="/login"
        className="inline-flex min-h-[44px] items-center text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline sm:min-h-0"
      >
        Masuk
      </Link>
    );
  }

  if (!isReady) {
    return (
      <div className="size-10 shrink-0 animate-pulse rounded-lg bg-muted" aria-hidden />
    );
  }

  if (isLoggedIn && user) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        title={`Keluar dari akun (${user.name})`}
        aria-label={`Keluar dari akun (${user.name})`}
        className="h-9 shrink-0 gap-1.5 px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        onClick={async () => {
          await logout();
          window.location.href = "/";
        }}
      >
        <LogOut className="size-4" aria-hidden />
        <span className="hidden sm:inline">Keluar</span>
      </Button>
    );
  }

  return (
    <ButtonLink
      href="/login"
      variant="ghost"
      size="icon"
      title="Masuk / Daftar"
      aria-label="Masuk atau Daftar"
      className="size-10 shrink-0"
    >
      <User className="size-5" aria-hidden />
    </ButtonLink>
  );
}
