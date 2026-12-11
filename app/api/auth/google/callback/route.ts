import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { OAUTH_STATE_COOKIE } from "@/app/api/auth/google/route";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/lib/auth/session";

function getSiteOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;
  return new URL(request.url).origin;
}

function redirectWithCleanup(url: string) {
  const response = NextResponse.redirect(url);
  response.cookies.set(OAUTH_STATE_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function GET(request: Request) {
  const origin = getSiteOrigin(request);
  const reqUrl = new URL(request.url);
  const code = reqUrl.searchParams.get("code");
  const state = reqUrl.searchParams.get("state");
  const oauthError = reqUrl.searchParams.get("error");

  if (oauthError || !code || !state) {
    return redirectWithCleanup(`${origin}/login?error=google_cancelled`);
  }

  const cookieStore = await cookies();
  const savedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;
  if (!savedState || savedState !== state) {
    return redirectWithCleanup(`${origin}/login?error=invalid_state`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return redirectWithCleanup(`${origin}/login?error=google_not_configured`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return redirectWithCleanup(`${origin}/login?error=google_token_failed`);
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return redirectWithCleanup(`${origin}/login?error=google_token_failed`);
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (!userRes.ok) {
      return redirectWithCleanup(`${origin}/login?error=google_profile_failed`);
    }

    const profile = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    if (!profile.email || !profile.email_verified) {
      return redirectWithCleanup(`${origin}/login?error=email_unverified`);
    }

    const displayName =
      profile.name?.trim() || profile.email.split("@")[0] || "Reader";

    const sessionToken = createSessionToken({
      username: profile.email,
      name: displayName,
      email: profile.email,
      role: "reader",
    });

    const webhookUrl = process.env.NAWAKNOW_SUBSCRIBE_WEBHOOK_URL?.trim();
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: displayName,
            email: profile.email,
            source: "google-oauth",
            subscribedAt: new Date().toISOString(),
          }),
          signal: AbortSignal.timeout(4000),
        });
      } catch (err) {
        console.error("[google-oauth] subscriber webhook failed:", err);
      }
    }

    const response = redirectWithCleanup(`${origin}/?subscribed=1`);
    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, sessionCookieOptions());
    return response;
  } catch (err) {
    console.error("[google-oauth] callback error:", err);
    return redirectWithCleanup(`${origin}/login?error=google_callback_error`);
  }
}
