import { NextResponse } from "next/server";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { email?: string };
    const email = String(body.email || "").trim().toLowerCase();

    if (!EMAIL_PATTERN.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Masukkan alamat email yang valid." },
        { status: 400 }
      );
    }

    const webhookUrl = process.env.NAWAKNOW_SUBSCRIBE_WEBHOOK_URL?.trim();
    if (!webhookUrl) {
      return NextResponse.json(
        { ok: false, error: "Layanan newsletter belum dikonfigurasi." },
        { status: 503 }
      );
    }

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: email.split("@")[0],
        email,
        source: "footer-newsletter",
        subscribedAt: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: "Gagal menyimpan email. Coba lagi sebentar." },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[subscribe] error:", err);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan. Coba lagi sebentar." },
      { status: 500 }
    );
  }
}
