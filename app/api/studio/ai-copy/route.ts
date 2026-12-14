import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/session";

interface AiCopyRequest {
  title?: string;
  excerpt?: string;
  body?: string[];
  category?: string;
  source?: string;
  apiKey?: string;
}

interface AiCopyResponse {
  coverHeadline: string;
  bulletsText: string;
  bottomText: string;
  releaseLead: string;
  reelsHooks: string[];
  caption: string;
}

function buildStudioPrompt(payload: AiCopyRequest): string {
  const title = (payload.title || "").trim();
  const category = (payload.category || "News").trim();
  const source = (payload.source || "Nawaknow Media").trim();
  const bodyText = (payload.body && payload.body.length > 0
    ? payload.body.join("\n\n")
    : payload.excerpt || ""
  ).slice(0, 3200);

  return [
    "Kamu adalah Creative & Social Media Editor untuk Nawaknow Media (media musik independen Indonesia, gaya bahasa tajam, akrab, informatif, tidak kaku, tidak alay).",
    "Dari materi berita/rilisan berikut, buatkan paket copy siap pakai untuk Instagram Carousel, NAWRELEASE!, dan Reels/TikTok.",
    "",
    "Keluarkan HANYA JSON valid dengan struktur persis ini:",
    "{",
    '  "coverHeadline": "Headline singkat & nampol maks 65 karakter untuk Slide 1",',
    '  "bulletsText": "3 sampai 4 poin penting dipisah \\n (tiap poin maks 80 karakter, tanpa simbol bullet)",',
    '  "bottomText": "1 kalimat konteks penutup maks 160 karakter untuk Slide 2",',
    '  "releaseLead": "1-2 kalimat lead NAWRELEASE! dengan format **Nama Artis** untuk bold dan *\\"Judul Lagu\\"* untuk miring-bold",',
    '  "reelsHooks": ["OPSI HOOK 1 HURUF KAPITAL MAKS 60 KARAKTER", "OPSI HOOK 2", "OPSI HOOK 3"],',
    '  "caption": "Caption IG/TikTok siap upload 2 paragraf pendek + ajakan baca di nawaknow.id + 4-5 hashtag relevan"',
    "}",
    "",
    `Kategori: ${category}`,
    `Sumber: ${source}`,
    `Judul: ${title}`,
    "",
    "Materi:",
    bodyText,
  ].join("\n");
}

function parseAiJson(raw: string | undefined): AiCopyResponse | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned) as Partial<AiCopyResponse>;
    if (!parsed.coverHeadline && !parsed.reelsHooks) return null;
    return {
      coverHeadline: String(parsed.coverHeadline || "").trim(),
      bulletsText: String(parsed.bulletsText || "").trim(),
      bottomText: String(parsed.bottomText || "").trim(),
      releaseLead: String(parsed.releaseLead || "").trim(),
      reelsHooks: Array.isArray(parsed.reelsHooks)
        ? parsed.reelsHooks
            .map((h) => String(h || "").trim().toUpperCase().slice(0, 72))
            .filter(Boolean)
            .slice(0, 3)
        : [],
      caption: String(parsed.caption || "").trim(),
    };
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return parseAiJson(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callGemini(apiKey: string, prompt: string): Promise<AiCopyResponse | null> {
  for (const model of ["gemini-2.5-flash", "gemini-2.0-flash"]) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey.trim()
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.5,
            },
          }),
          signal: AbortSignal.timeout(20000),
        }
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      const parsed = parseAiJson(text);
      if (parsed) return parsed;
    } catch {
      continue;
    }
  }
  return null;
}

async function callOpenAiCompatible(
  endpoint: string,
  apiKey: string,
  models: string[],
  prompt: string
): Promise<AiCopyResponse | null> {
  for (const model of models) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.5,
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = data.choices?.[0]?.message?.content;
      const parsed = parseAiJson(text);
      if (parsed) return parsed;
    } catch {
      continue;
    }
  }
  return null;
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if ("errorResponse" in auth) return auth.errorResponse;

  let body: AiCopyRequest;
  try {
    body = (await request.json()) as AiCopyRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.title?.trim()) {
    return NextResponse.json({ error: "Judul artikel kosong." }, { status: 400 });
  }

  const userKey = body.apiKey?.trim() || "";
  const geminiKey =
    (userKey.startsWith("AIza") ? userKey : "") ||
    process.env.GEMINI_API_KEY?.trim() ||
    "";
  const groqKey =
    (userKey.startsWith("gsk_") ? userKey : "") ||
    process.env.GROQ_API_KEY?.trim() ||
    "";
  const clarioKey =
    (userKey && !userKey.startsWith("AIza") && !userKey.startsWith("gsk_")
      ? userKey
      : "") ||
    process.env.CLARIO_API_KEY?.trim() ||
    "";

  if (!geminiKey && !groqKey && !clarioKey) {
    return NextResponse.json(
      {
        error:
          "API Key AI belum diisi. Masukkan Gemini / Groq / Clario API key di kolom AI Key (tersimpan di browser) atau .env.local.",
      },
      { status: 400 }
    );
  }

  const prompt = buildStudioPrompt(body);

  let result: AiCopyResponse | null = null;
  if (geminiKey) {
    result = await callGemini(geminiKey, prompt);
  }
  if (!result && groqKey) {
    result = await callOpenAiCompatible(
      "https://api.groq.com/openai/v1/chat/completions",
      groqKey,
      ["llama-3.3-70b-versatile", "qwen/qwen3-32b"],
      prompt
    );
  }
  if (!result && clarioKey) {
    result = await callOpenAiCompatible(
      "https://clariohub.id/v1/chat/completions",
      clarioKey,
      ["clario/gemini-3.7-flash-auto", "clario/glm-5.3-flash-auto"],
      prompt
    );
  }

  if (!result) {
    return NextResponse.json(
      { error: "AI gagal menghasilkan copy. Cek kembali API key atau kuota." },
      { status: 502 }
    );
  }

  return NextResponse.json(result);
}
