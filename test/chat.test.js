import { describe, it, expect, vi, beforeEach } from "vitest";
import { AxiosError } from "axios";

vi.mock("src/stores/user", () => ({
  useUserStore: () => ({ logout: vi.fn() }),
}));

vi.mock("quasar", () => ({
  Loading: { hide: vi.fn() },
  Notify: { create: vi.fn() },
}));

import { serviceHttp } from "src/utils/serviceHttp";
import {
  construirPayload,
  renderMarkdown,
  mensajeError,
  enviarMensaje,
} from "src/utils/chat";

function errorCon(status, data = {}) {
  const response = { status, data, headers: {}, config: {} };
  return new AxiosError("fail", "ERR_BAD_REQUEST", {}, {}, response);
}

describe("construirPayload", () => {
  it("keeps only the last 10 messages", () => {
    const historial = Array.from({ length: 15 }, (_, i) => ({
      role: i % 2 === 0 ? "user" : "assistant",
      content: `m${i}`,
    }));
    const { mensajes } = construirPayload(historial);
    expect(mensajes.length).toBeLessThanOrEqual(10);
    expect(mensajes[mensajes.length - 1]).toEqual({ role: "user", content: "m14" });
    expect(mensajes[0].role).toBe("user");
  });

  it("filters invalid roles and extra fields", () => {
    const { mensajes } = construirPayload([
      { role: "system", content: "x" },
      { role: "user", content: "hola", id: 1, error: false },
    ]);
    expect(mensajes).toEqual([{ role: "user", content: "hola" }]);
  });

  it("trims and drops empty or whitespace messages", () => {
    const { mensajes } = construirPayload([
      { role: "user", content: "  hola  " },
      { role: "assistant", content: "   " },
      { role: "user", content: "" },
    ]);
    expect(mensajes).toEqual([{ role: "user", content: "hola" }]);
  });

  it("cuts content to 1000 chars", () => {
    const { mensajes } = construirPayload([{ role: "user", content: "a".repeat(1500) }]);
    expect(mensajes[0].content).toHaveLength(1000);
  });

  it("merges consecutive user messages", () => {
    const { mensajes } = construirPayload([
      { role: "user", content: "a" },
      { role: "user", content: "b" },
    ]);
    expect(mensajes).toEqual([{ role: "user", content: "a\n\nb" }]);
  });

  it("guarantees alternation ending in user", () => {
    const { mensajes } = construirPayload([
      { role: "user", content: "a" },
      { role: "assistant", content: "r" },
      { role: "user", content: "b" },
      { role: "assistant", content: "Error", error: true },
      { role: "user", content: "c" },
    ]);
    expect(mensajes).toEqual([
      { role: "user", content: "a" },
      { role: "assistant", content: "r" },
      { role: "user", content: "b\n\nc" },
    ]);
  });

  it("keeps the most recent text when a merge exceeds 1000 chars", () => {
    const { mensajes } = construirPayload([
      { role: "user", content: "a".repeat(900) },
      { role: "user", content: "b".repeat(900) },
    ]);
    expect(mensajes[0].content).toHaveLength(1000);
    expect(mensajes[0].content.endsWith("b".repeat(900))).toBe(true);
  });

  it("drops leading assistant messages (welcome)", () => {
    const { mensajes } = construirPayload([
      { role: "assistant", content: "Bienvenido" },
      { role: "user", content: "hola" },
    ]);
    expect(mensajes).toEqual([{ role: "user", content: "hola" }]);
  });

  it("drops error messages", () => {
    const { mensajes } = construirPayload([
      { role: "user", content: "a" },
      { role: "assistant", content: "Error", error: true },
      { role: "user", content: "b" },
    ]);
    expect(mensajes).toEqual([{ role: "user", content: "a\n\nb" }]);
  });
});

describe("renderMarkdown", () => {
  function dom(html) {
    const div = document.createElement("div");
    div.innerHTML = html;
    return div;
  }

  it("renders markdown images as their alt text", () => {
    const div = dom(renderMarkdown("![logo <b>x</b>](https://x/?q=secreto)"));
    expect(div.querySelector("img")).toBeNull();
    expect(div.textContent).toContain("logo");
    expect(div.innerHTML).not.toContain("https://x/");
  });

  it("blocks raw img tags", () => {
    const div = dom(renderMarkdown("<img src=x onerror=alert(1)>"));
    expect(div.querySelector("img")).toBeNull();
    expect(div.querySelector("[onerror]")).toBeNull();
  });

  it.each(["javascript:alert(1)", "data:text/html;base64,PHNjcmlwdD4="])(
    "produces no link with %s href",
    (url) => {
      const div = dom(renderMarkdown(`[x](${url})`));
      div.querySelectorAll("[href]").forEach((el) => {
        expect(el.getAttribute("href")).not.toMatch(/^\s*(javascript|data):/i);
      });
    }
  );

  it("renders bold and lists", () => {
    const html = renderMarkdown("**hola**\n\n- uno\n- dos");
    expect(html).toContain("<strong>hola</strong>");
    expect(html).toContain("<li>uno</li>");
  });

  it("strips scripts, handlers and javascript: links", () => {
    const html = renderMarkdown(
      '<script>alert(1)</script><img src=x onerror="alert(1)">\n\n[x](javascript:alert(1))'
    );
    const div = document.createElement("div");
    div.innerHTML = html;
    expect(div.querySelector("script")).toBeNull();
    expect(div.querySelector("[onerror]")).toBeNull();
    div.querySelectorAll("a").forEach((a) => {
      expect(a.getAttribute("href") || "").not.toMatch(/javascript:/i);
    });
    expect(html).not.toContain("<script");
  });

  it("opens links in a new tab safely", () => {
    const html = renderMarkdown("[sitio](https://example.com)");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("returns empty string for empty input", () => {
    expect(renderMarkdown("")).toBe("");
  });
});

describe("mensajeError", () => {
  it("uses backend sMessage", () => {
    expect(mensajeError(errorCon(400, { ok: false, sMessage: "Mal" }))).toBe("Mal");
  });
  it("handles 429", () => {
    expect(mensajeError(errorCon(429))).toMatch(/demasiados/i);
  });
  it("handles 503", () => {
    expect(mensajeError(errorCon(503))).toMatch(/no está disponible/i);
  });
  it("handles network errors", () => {
    expect(mensajeError(new AxiosError("Network Error", "ERR_NETWORK"))).toMatch(/conexión/i);
  });
  it("handles generic errors", () => {
    expect(mensajeError(new Error("x"))).toMatch(/error/i);
  });
});

describe("enviarMensaje", () => {
  let lastConfig;
  beforeEach(() => {
    lastConfig = null;
  });

  function responder(data) {
    serviceHttp.defaults.adapter = (config) => {
      lastConfig = config;
      return Promise.resolve({ status: 200, data, headers: {}, config });
    };
  }

  it("posts payload and returns respuesta", async () => {
    responder({ ok: true, sMessage: "OK", data: { respuesta: "Hola" } });
    const r = await enviarMensaje([
      { role: "assistant", content: "Bienvenido" },
      { role: "user", content: " hola " },
    ]);
    expect(r).toBe("Hola");
    expect(lastConfig.url).toBe("/chat");
    expect(JSON.parse(lastConfig.data)).toEqual({
      mensajes: [{ role: "user", content: "hola" }],
    });
  });

  it("throws on ok:false", async () => {
    responder({ ok: false, sMessage: "Falló" });
    await expect(enviarMensaje([{ role: "user", content: "a" }])).rejects.toThrow("Falló");
  });
});
