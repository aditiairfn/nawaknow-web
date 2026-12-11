"use client";

import { LogOut, User } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

export function SiteHeaderAuth() {
  const { isReady, isLoggedIn, user, logout } = useAuth();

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
        size="icon"
        title={`Log out (${user.name})`}
        aria-label="Log out"
        className="size-10 shrink-0"
        onClick={async () => {
          await logout();
          window.location.href = "/";
        }}
      >
        <LogOut className="size-5" aria-hidden />
      </Button>
    );
  }

  return (
    <ButtonLink
      href="/login"
      variant="ghost"
      size="icon"
      title="Login / Sign up"
      aria-label="Login atau Daftar"
      className="size-10 shrink-0"
    >
      <User className="size-5" aria-hidden />
    </ButtonLink>
  );
}
