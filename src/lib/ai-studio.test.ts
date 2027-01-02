import { describe, expect, it } from "vitest";
import {
  buildPrintReadyPrompt,
  detectAiEngineStatus,
  evaluatePromptModeration,
} from "@/lib/ai-studio";
import {
  applyMatchStyleToLayers,
  getContextualMatchStyles,
  MATCH_STYLE_PRESETS,
} from "@/lib/match-styles";
import type { DesignLayer } from "@/contracts/design";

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

  it("rankea Estilos Match según el contenido actual y los aplica de forma no destructiva", () => {
    const sampleLayers: DesignLayer[] = [
      {
        id: "img-base",
        type: "image",
        name: "Supra MK4 Sakura JDM",
        src: "/samples/sample-supra-jdm.jpg",
        naturalWidth: 1080,
        naturalHeight: 1920,
        x: 50,
        y: 50,
        scale: 0.9,
        rotation: 0,
        opacity: 1,
        blendMode: "normal",
        flipX: false,
        flipY: false,
        brightness: 100,
        contrast: 100,
        saturate: 100,
        grayscale: 0,
        sepia: 0,
        hueRotate: 0,
        glowColor: "#000000",
        glowBlur: 0,
        maskShape: "none",
        visible: true,
        locked: false,
      },
      {
        id: "img-top",
        type: "image",
        name: "Blood Moon Dark Anime",
        src: "/samples/sample-anime-dark.jpg",
        naturalWidth: 1080,
        naturalHeight: 1920,
        x: 50,
        y: 50,
        scale: 0.85,
        rotation: 0,
        opacity: 1,
        blendMode: "normal",
        flipX: false,
        flipY: false,
        brightness: 100,
        contrast: 100,
        saturate: 100,
        grayscale: 0,
        sepia: 0,
        hueRotate: 0,
        glowColor: "#000000",
        glowBlur: 0,
        maskShape: "none",
        visible: true,
        locked: false,
      },
    ];

    const ranked = getContextualMatchStyles(sampleLayers, "Supra Anime Dark");
    expect(ranked[0].id).toBe("streetwear-crimson");

    const crimson = MATCH_STYLE_PRESETS.find((p) => p.id === "streetwear-crimson")!;
    const applied = applyMatchStyleToLayers(sampleLayers, crimson);
    expect(applied.layers).toHaveLength(2);
    expect(applied.layers[1].type === "image" && applied.layers[1].glowBlur).toBeGreaterThan(0);
    expect(applied.masterLook.tintOpacity).toBeGreaterThan(0);
  });
});
