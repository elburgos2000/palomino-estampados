import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { z } from "zod";
import {
  AiModeSchema,
  AiStylePresetSchema,
  buildPrintReadyPrompt,
  detectAiEngineStatus,
  evaluatePromptModeration,
} from "@/lib/ai-studio";

const RequestSchema = z.object({
  prompt: z.string().min(1).max(600),
  stylePreset: AiStylePresetSchema,
  mode: AiModeSchema.default("generate"),
  blankName: z.string().optional(),
  isDarkBlank: z.boolean().optional(),
  /** Up to 4 images: base64 data URLs or safe local /samples/... paths */
  referenceImages: z.array(z.string()).max(4).optional().default([]),
});

interface DecodedImage {
  buffer: Buffer;
  mimeType: string;
  filename: string;
}

async function resolveReferenceImage(
  src: string,
  idx: number
): Promise<DecodedImage | null> {
  if (!src) return null;

  // Case 1: Data URL uploaded from browser or previous AI result
  if (src.startsWith("data:image/")) {
    const match = src.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) return null;
    const mimeType = match[1];
    // Skip SVG data URLs for diffusion models
    if (mimeType.includes("svg")) return null;
    const ext = mimeType.split("/")[1]?.replace("jpeg", "jpg") || "png";
    return {
      buffer: Buffer.from(match[2], "base64"),
      mimeType,
      filename: `ref_${idx}.${ext}`,
    };
  }

  // Case 2: Safe local template asset under /samples/ or /blanks/
  if (src.startsWith("/samples/") || src.startsWith("/blanks/")) {
    const publicDir = path.resolve(process.cwd(), "public");
    const targetPath = path.resolve(publicDir, src.replace(/^\/+/, ""));
    if (!targetPath.startsWith(publicDir)) return null;
    const buffer = await readFile(targetPath);
    const ext = path.extname(targetPath).toLowerCase();
    const mimeType =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : "image/jpeg";
    return {
      buffer,
      mimeType,
      filename: `ref_${idx}${ext || ".jpg"}`,
    };
  }

  return null;
}

/**
 * Optional ultra-fast Spanish -> English print prompt enhancer using Cloudflare Llama 3.1 8B Fast
 * (uses negligible neurons and dramatically improves FLUX adherence to Spanish requests).
 */
async function translatePromptWithCloudflare(
  accountId: string,
  apiToken: string,
  spanishPrompt: string,
  mode: "generate" | "edit",
  referenceCount: number
): Promise<string> {
  try {
    const systemPrompt =
      mode === "edit" && referenceCount > 0
        ? `You are a print-graphic prompt translator for FLUX.2 image editing. Translate the user's Spanish editing instruction into a concise, vivid English instruction (max 55 words). Keep references to image0${referenceCount > 1 ? ", image1" : ""} naturally. Focus on graphic design suitable for t-shirt/mug printing. Return ONLY the English text.`
        : "You are a print-graphic prompt translator for FLUX image generation. Translate the user's Spanish design idea into a concise, vivid English visual description (max 55 words) suitable for a standalone apparel/mug graphic. Return ONLY the English text.";

    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/meta/llama-3.1-8b-instruct-fast`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: spanishPrompt },
          ],
          max_tokens: 120,
        }),
      }
    );

    if (!res.ok) return spanishPrompt;
    const data = await res.json();
    const translated = data?.result?.response?.trim();
    return translated && translated.length > 4 ? translated : spanishPrompt;
  } catch {
    return spanishPrompt;
  }
}

async function runCloudflareFlux(params: {
  accountId: string;
  apiToken: string;
  model: string;
  prompt: string;
  images: DecodedImage[];
}): Promise<{ dataUrl: string; width: number; height: number }> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${params.accountId}/ai/run/${params.model}`;

  let res: Response;

  if (params.model.includes("flux-2")) {
    // FLUX.2 Klein / Dev require multipart/form-data and accept image0..image3
    const form = new FormData();
    form.append("prompt", params.prompt);
    form.append("width", "1024");
    form.append("height", "1024");

    params.images.slice(0, 4).forEach((img, idx) => {
      const uint8 = new Uint8Array(img.buffer);
      const blob = new Blob([uint8], { type: img.mimeType });
      form.append(`image${idx}`, blob, img.filename);
    });

    res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.apiToken}`,
      },
      body: form,
    });
  } else {
    // flux-1-schnell accepts JSON
    res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${params.apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: params.prompt,
        steps: 4,
      }),
    });
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Cloudflare Workers AI devolvió HTTP ${res.status}: ${errText.slice(0, 260)}`
    );
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.startsWith("image/")) {
    const arrayBuffer = await res.arrayBuffer();
    const b64 = Buffer.from(arrayBuffer).toString("base64");
    return {
      dataUrl: `data:${contentType.split(";")[0]};base64,${b64}`,
      width: 1024,
      height: 1024,
    };
  }

  const json = await res.json();
  const base64Img: string | undefined = json?.result?.image ?? json?.image;
  if (!base64Img) {
    throw new Error(
      `Cloudflare no devolvió imagen en la respuesta: ${JSON.stringify(json).slice(0, 200)}`
    );
  }

  // Detect PNG vs JPEG magic prefix in base64
  const mime = base64Img.startsWith("iVBOR") ? "image/png" : "image/jpeg";
  return {
    dataUrl: `data:${mime};base64,${base64Img}`,
    width: 1024,
    height: 1024,
  };
}

async function runGeminiImage(params: {
  apiKey: string;
  model: string;
  prompt: string;
  images: DecodedImage[];
}): Promise<{ dataUrl: string; width: number; height: number }> {
  const parts: Array<Record<string, unknown>> = [{ text: params.prompt }];

  for (const img of params.images.slice(0, 4)) {
    parts.push({
      inline_data: {
        mime_type: img.mimeType,
        data: img.buffer.toString("base64"),
      },
    });
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${params.model}:generateContent?key=${params.apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Gemini Image API devolvió HTTP ${res.status}: ${errText.slice(0, 260)}`
    );
  }

  const data = await res.json();
  const candidateParts = data?.candidates?.[0]?.content?.parts ?? [];
  const imgPart = candidateParts.find(
    (p: Record<string, unknown>) => p.inlineData || p.inline_data
  );
  const inline = imgPart?.inlineData ?? imgPart?.inline_data;

  if (!inline?.data) {
    throw new Error("Gemini no devolvió una imagen generada.");
  }

  const mime = inline.mimeType ?? inline.mime_type ?? "image/png";
  return {
    dataUrl: `data:${mime};base64,${inline.data}`,
    width: 1024,
    height: 1024,
  };
}

export async function GET() {
  return NextResponse.json(detectAiEngineStatus());
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = RequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Solicitud inválida para el Estudio IA.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { prompt, stylePreset, mode, blankName, isDarkBlank, referenceImages } =
      parsed.data;

    const moderation = evaluatePromptModeration(prompt);
    if (!moderation.allowed) {
      return NextResponse.json(
        { error: moderation.reason, moderationPassed: false },
        { status: 422 }
      );
    }

    const engineStatus = detectAiEngineStatus();
    if (!engineStatus.configured) {
      return NextResponse.json(
        {
          error:
            "Aún no has conectado tu API gratuita de Cloudflare Workers AI en .env.local (CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN).",
          needsSetup: true,
          engineStatus,
        },
        { status: 503 }
      );
    }

    // Decode reference images when editing/combining
    const decodedRefs: DecodedImage[] = [];
    if (mode === "edit" && referenceImages.length > 0) {
      for (let i = 0; i < referenceImages.length; i++) {
        const decoded = await resolveReferenceImage(referenceImages[i], i);
        if (decoded) decodedRefs.push(decoded);
      }
      if (decodedRefs.length === 0) {
        return NextResponse.json(
          {
            error:
              "En modo Editar debes incluir al menos una imagen válida (el arte actual del lienzo o una foto PNG/JPG subida).",
          },
          { status: 400 }
        );
      }
    }

    if (engineStatus.provider === "cloudflare") {
      const accountId = process.env.CLOUDFLARE_ACCOUNT_ID!;
      const apiToken = process.env.CLOUDFLARE_API_TOKEN!;

      const translatedIdea = await translatePromptWithCloudflare(
        accountId,
        apiToken,
        prompt,
        mode,
        decodedRefs.length
      );

      const finalPrompt = buildPrintReadyPrompt({
        userPrompt: translatedIdea,
        stylePreset,
        mode,
        referenceCount: decodedRefs.length,
        blankLabel: blankName,
        isDarkBlank,
      });

      const generated = await runCloudflareFlux({
        accountId,
        apiToken,
        model: engineStatus.model,
        prompt: finalPrompt,
        images: decodedRefs,
      });

      return NextResponse.json({
        ok: true,
        provider: "cloudflare",
        model: engineStatus.model,
        mode,
        moderationPassed: true,
        enhancedPrompt: finalPrompt,
        artworkSrc: generated.dataUrl,
        naturalWidth: generated.width,
        naturalHeight: generated.height,
        generatedAt: new Date().toISOString(),
      });
    }

    if (engineStatus.provider === "gemini") {
      const finalPrompt = buildPrintReadyPrompt({
        userPrompt: prompt,
        stylePreset,
        mode,
        referenceCount: decodedRefs.length,
        blankLabel: blankName,
        isDarkBlank,
      });

      const generated = await runGeminiImage({
        apiKey: process.env.GEMINI_API_KEY!,
        model: engineStatus.model,
        prompt: finalPrompt,
        images: decodedRefs,
      });

      return NextResponse.json({
        ok: true,
        provider: "gemini",
        model: engineStatus.model,
        mode,
        moderationPassed: true,
        enhancedPrompt: finalPrompt,
        artworkSrc: generated.dataUrl,
        naturalWidth: generated.width,
        naturalHeight: generated.height,
        generatedAt: new Date().toISOString(),
      });
    }

    return NextResponse.json(
      {
        error:
          "El motor seleccionado requiere configuración adicional. Usa Cloudflare Workers AI (gratis) o Gemini API.",
      },
      { status: 501 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error interno generando imagen IA.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
