import { describe, expect, it } from "vitest";
import {
  buildProceduralStudioArtSvg,
  evaluatePromptModeration,
} from "@/lib/ai-studio";

describe("Estudio IA — Moderación de Copyright y Generación Vectorial HD", () => {
  it("bloquea prompts vacíos o con logotipos registrados explícitos", () => {
    expect(evaluatePromptModeration("ok").allowed).toBe(false);
    expect(
      evaluatePromptModeration("hazme un nike swoosh gigante").allowed
    ).toBe(false);
  });

  it("permite prompts originales y genera un SVG print-ready 1200x1200 en data URL", () => {
    const prompt = "Moto superbike estilo Tokyo con mi nombre Camilo";
    expect(evaluatePromptModeration(prompt).allowed).toBe(true);

    const art = buildProceduralStudioArtSvg(prompt, "jdm-poster");
    expect(art.naturalWidth).toBe(1200);
    expect(art.naturalHeight).toBe(1200);
    expect(art.dataUrl.startsWith("data:image/svg+xml;base64,")).toBe(true);
  });
});
