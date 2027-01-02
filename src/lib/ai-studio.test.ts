import { describe, expect, it } from "vitest";
import {
  buildPrintReadyPrompt,
  detectAiEngineStatus,
  evaluatePromptModeration,
} from "@/lib/ai-studio";

describe("Estudio IA Real — Prompting Print-Ready, Edición Multi-Imagen y Motores", () => {
  it("bloquea prompts vacíos o con términos bloqueados por moderación", () => {
    expect(evaluatePromptModeration("ok").allowed).toBe(false);
    expect(
      evaluatePromptModeration("hazme un nike swoosh oficial gigante").allowed
    ).toBe(false);
    expect(
      evaluatePromptModeration("agrega a un samurai con el supra mk4 estilo anime")
        .allowed
    ).toBe(true);
  });

  it("construye prompts aislados sin mockup para generación y referencia image0/image1 en edición", () => {
    const genPrompt = buildPrintReadyPrompt({
      userPrompt: "Samurai cyberpunk con auto deportivo",
      stylePreset: "anime-ink",
      mode: "generate",
      referenceCount: 0,
      blankLabel: "Camiseta Oversize",
      isDarkBlank: false,
    });
    expect(genPrompt).toContain("pure solid white background");
    expect(genPrompt).toContain("DO NOT draw the garment");

    const editPrompt = buildPrintReadyPrompt({
      userPrompt: "Combina el carro con nubes rojas",
      stylePreset: "jdm-poster",
      mode: "edit",
      referenceCount: 2,
      blankLabel: "Buso Hoodie",
      isDarkBlank: true,
    });
    expect(editPrompt).toContain("image0 and image1");
    expect(editPrompt).toContain("pure solid jet-black background");
  });

  it("detecta correctamente Cloudflare FLUX.2, Gemini o estado sin configurar", () => {
    const cf = detectAiEngineStatus({
      CLOUDFLARE_ACCOUNT_ID: "acc_123",
      CLOUDFLARE_API_TOKEN: "tok_456",
    });
    expect(cf.configured).toBe(true);
    expect(cf.provider).toBe("cloudflare");
    expect(cf.supportsEdit).toBe(true);
    expect(cf.maxReferenceImages).toBe(4);

    const unconfigured = detectAiEngineStatus({});
    expect(unconfigured.configured).toBe(false);
    expect(unconfigured.provider).toBe("unconfigured");
  });
});
