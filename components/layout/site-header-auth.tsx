"use client";

import { LayoutDashboard, LogOut, User } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

export function SiteHeaderAuth() {
  const { isReady, isAuthor, canAccessCms, isLoggedIn, user, logout } =
    useAuth();

  if (!isReady) {
    return (
      <div className="size-10 animate-pulse rounded-lg bg-muted" aria-hidden />
    );
  }

  if (isLoggedIn && user) {
    return (
      <div className="flex items-center gap-1.5">
        {canAccessCms ? (
          <ButtonLink
            href={isAuthor ? "/admin/posts" : "/admin"}
            variant="outline"
            size="icon"
            title={`CMS (${user.name})`}
            aria-label="Buka CMS"
          >
            <LayoutDashboard className="size-4" aria-hidden />
          </ButtonLink>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title={`Log out (${user.name})`}
          aria-label="Log out"
          onClick={async () => {
            await logout();
            window.location.href = "/";
          }}
        >
          <LogOut className="size-4" aria-hidden />
        </Button>
      </div>
    );
  }

  return (
    <ButtonLink
      href="/login"
      variant="outline"
      size="icon"
      title="Login / Sign up"
      aria-label="Login atau Daftar"
      className="size-10 shrink-0"
    >
      <User className="size-4" aria-hidden />
    </ButtonLink>
  );
}
