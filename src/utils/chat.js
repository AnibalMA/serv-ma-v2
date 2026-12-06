import { Marked } from "marked";
import { serviceHttp } from "src/utils/serviceHttp";
import { sanitize } from "src/utils/safeHtml";

const MAX_MENSAJES = 10;
const MAX_CARACTERES = 1000;
const ROLES = ["user", "assistant"];

function escaparHtml(texto) {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Raw HTML in the model's answer is shown as text, never parsed
const marked = new Marked({
  async: false,
  gfm: true,
  breaks: true,
  renderer: {
    html({ text }) {
      return escaparHtml(text);
    },
    // Images would load remote resources, so only their alt text is shown
    image({ text }) {
      return escaparHtml(text || "");
    },
  },
});

function unirConsecutivos(mensajes) {
  return mensajes.reduce((unidos, m) => {
    const anterior = unidos[unidos.length - 1];
    if (anterior?.role === m.role) {
      anterior.content = `${anterior.content}\n\n${m.content}`.slice(-MAX_CARACTERES);
    } else {
      unidos.push({ ...m });
    }
    return unidos;
  }, []);
}

export function construirPayload(historial = []) {
  const limpios = historial
    .filter((m) => m && !m.error && ROLES.includes(m.role))
    .map((m) => ({
      role: m.role,
      content: String(m.content ?? "").trim().slice(0, MAX_CARACTERES),
    }))
    .filter((m) => m.content);

  const mensajes = unirConsecutivos(limpios).slice(-MAX_MENSAJES);

  while (mensajes.length && mensajes[0].role !== "user") mensajes.shift();

  return { mensajes };
}

export function renderMarkdown(md) {
  if (!md) return "";

  const template = document.createElement("template");
  template.innerHTML = sanitize(marked.parse(String(md)));
  template.content.querySelectorAll("img").forEach((img) => img.remove());
  template.content.querySelectorAll("a").forEach((a) => {
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener noreferrer");
  });
  return template.innerHTML;
}

export function mensajeError(error) {
  const sMessage = error?.response?.data?.sMessage;
  if (sMessage) return sMessage;

  const status = error?.response?.status;
  if (status === 429) {
    return "Has enviado demasiados mensajes. Espera unos minutos e inténtalo de nuevo.";
  }
  if (status === 503) return "El asistente no está disponible en este momento.";
  if (error?.code === "ERR_NETWORK" || (error?.request && !error?.response)) {
    return "No se pudo conectar con el servidor. Revisa tu conexión.";
  }
  return "Ocurrió un error al consultar al asistente. Inténtalo nuevamente.";
}

export async function enviarMensaje(historial) {
  const { data } = await serviceHttp.post("/chat", construirPayload(historial));
  if (!data?.ok) {
    throw new Error(data?.sMessage || "Respuesta inválida del asistente");
  }
  return data.data?.respuesta ?? "";
}
