import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "nawaknow_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionRole = "admin" | "author" | "reader";

export type SessionUser = {
  username: string;
  name: string;
  role: SessionRole;
  email?: string;
};

type SessionPayload = SessionUser & {
  exp: number;
};

function getAuthSecret(): string | null {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured) {
    return configured;
  }
  if (process.env.NODE_ENV !== "production") {
    return "nawaknow-dev-only-secret-change-in-production";
  }
  return null;
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac("sha256", secret).update(encodedPayload).digest("base64url");
}

export function createSessionToken(user: SessionUser): string {
  const secret = getAuthSecret();
  if (!secret) {
    throw new Error("AUTH_SECRET is not configured in production.");
  }

  const payload: SessionPayload = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(encoded, secret);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const secret = getAuthSecret();
  if (!secret) return null;

  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = signPayload(encoded, secret);
  if (!safeEqualText(sig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<SessionPayload>;

    if (
      typeof parsed.username !== "string" ||
      typeof parsed.name !== "string" ||
      (parsed.role !== "admin" &&
        parsed.role !== "author" &&
        parsed.role !== "reader") ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }

    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return {
      username: parsed.username,
      name: parsed.name,
      role: parsed.role,
      ...(typeof parsed.email === "string" ? { email: parsed.email } : {}),
    };
  } catch {
    return null;
  }
}

export function verifyServerCredentials(
  username: string,
  password: string
): SessionUser | null {
  const normalizedUser = username.trim();
  if (!normalizedUser || !password) return null;

  const isProd = process.env.NODE_ENV === "production";

  const adminUser = process.env.ADMIN_USERNAME?.trim() || "admin";
  const adminPass = process.env.ADMIN_PASSWORD ?? (isProd ? "" : "admin123");
  if (adminPass && safeEqualText(normalizedUser, adminUser) && safeEqualText(password, adminPass)) {
    return {
      username: adminUser,
      name: process.env.ADMIN_DISPLAY_NAME?.trim() || "Nawaknow Admin",
      role: "admin",
    };
  }

  const authorUser = process.env.AUTHOR_USERNAME?.trim() || "author";
  const authorPass = process.env.AUTHOR_PASSWORD ?? (isProd ? "" : "author123");
  if (authorPass && safeEqualText(normalizedUser, authorUser) && safeEqualText(password, authorPass)) {
    return {
      username: authorUser,
      name: process.env.AUTHOR_DISPLAY_NAME?.trim() || "Staff Writer",
      role: "author",
    };
  }

  return null;
}

export async function getSessionFromCookies(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireAdmin(): Promise<
  { user: SessionUser } | { errorResponse: NextResponse }
> {
  const user = await getSessionFromCookies();
  if (!user) {
    return {
      errorResponse: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }
  if (user.role !== "admin") {
    return {
      errorResponse: NextResponse.json({ error: "Forbidden." }, { status: 403 }),
    };
  }
  return { user };
}

export function sessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}
