<template>
  <div class="chat-asistente">
    <q-btn
      v-if="!abierto"
      fab
      round
      color="primary"
      :icon="iconoChat"
      class="chat-asistente__fab"
      aria-label="Abrir asistente"
      @click="abrir"
    >
      <q-tooltip>Asistente Serv MA</q-tooltip>
    </q-btn>

    <transition name="chat-asistente-fade">
      <q-card
        v-if="abierto"
        class="chat-asistente__panel column no-wrap"
        :class="{ 'chat-asistente__panel--mobile': $q.screen.lt.sm }"
        role="dialog"
        aria-label="Asistente Serv MA"
        @keydown.esc="cerrar"
      >
        <q-card-section class="chat-asistente__header row items-center no-wrap q-py-sm">
          <q-icon :name="iconoChat" size="sm" class="q-mr-sm" />
          <div class="text-subtitle1 text-weight-medium col ellipsis">
            Asistente Serv MA
          </div>
          <q-btn
            flat
            round
            dense
            icon="restart_alt"
            aria-label="Nueva conversación"
            :disable="cargando"
            @click="nuevaConversacion"
          >
            <q-tooltip>Nueva conversación</q-tooltip>
          </q-btn>
          <q-btn
            flat
            round
            dense
            icon="close"
            aria-label="Cerrar asistente"
            @click="cerrar"
          />
        </q-card-section>

        <div
          ref="lista"
          class="chat-asistente__mensajes col"
          aria-live="polite"
          aria-relevant="additions"
        >
          <div class="chat-asistente__burbuja chat-asistente__burbuja--assistant">
            <p class="q-mb-xs">{{ saludo }}</p>
            <p class="q-mb-xs">Puedo ayudarte con:</p>
            <ul class="q-my-none">
              <li>Tu deuda y boletas pendientes</li>
              <li>El estado de tus servicios</li>
              <li>Tu historial de pagos</li>
              <li>Preguntas frecuentes</li>
            </ul>
          </div>

          <div v-if="!historial.length" class="row q-gutter-xs q-mb-sm">
            <q-chip
              v-for="sugerencia in sugerencias"
              :key="sugerencia"
              clickable
              outline
              color="primary"
              :disable="cargando"
              @click="enviar(sugerencia)"
            >
              {{ sugerencia }}
            </q-chip>
          </div>

          <div
            v-for="(mensaje, i) in historial"
            :key="i"
            class="chat-asistente__burbuja"
            :class="[
              `chat-asistente__burbuja--${mensaje.role}`,
              { 'chat-asistente__burbuja--error': mensaje.error },
            ]"
          >
            <template v-if="mensaje.error">
              <span>{{ mensaje.content }}</span>
              <q-btn
                v-if="i === historial.length - 1"
                flat
                dense
                no-caps
                size="sm"
                icon="refresh"
                label="Reintentar"
                class="q-ml-xs"
                @click="reintentar"
              />
            </template>
            <div
              v-else-if="mensaje.role === 'assistant'"
              class="chat-asistente__markdown"
              v-html="renderMarkdown(mensaje.content)"
            />
            <span v-else class="chat-asistente__texto">{{ mensaje.content }}</span>
          </div>

          <div
            v-if="cargando"
            class="chat-asistente__burbuja chat-asistente__burbuja--assistant"
            aria-label="El asistente está escribiendo"
          >
            <q-spinner-dots size="24px" color="primary" />
          </div>
        </div>

        <q-separator />
        <div class="chat-asistente__entrada row items-end no-wrap q-pa-sm">
          <q-input
            ref="entrada"
            v-model="texto"
            class="col"
            type="textarea"
            autogrow
            dense
            outlined
            counter
            maxlength="1000"
            placeholder="Escribe tu pregunta…"
            aria-label="Mensaje para el asistente"
            input-style="max-height: 120px"
            @keydown.enter="onEnter"
          />
          <q-btn
            round
            flat
            color="primary"
            icon="send"
            class="q-ml-xs q-mb-lg"
            aria-label="Enviar mensaje"
            :disable="cargando || !texto.trim()"
            @click="enviar()"
          />
        </div>
      </q-card>
    </transition>
  </div>
</template>

<script>
import { useUserStore } from "src/stores/user";
import { enviarMensaje, mensajeError, renderMarkdown } from "src/utils/chat";
import { isChristmasSeason } from "src/utils/seasonalTheme";

export default {
  name: "ChatAsistente",
  data() {
    return {
      abierto: false,
      cargando: false,
      texto: "",
      historial: [],
      sugerencias: [
        "¿Cuánto debo?",
        "¿Cuándo vence mi servicio?",
        "¿Cómo pago?",
      ],
    };
  },
  computed: {
    iconoChat() {
      return isChristmasSeason() ? "card_giftcard" : "chat_bubble";
    },
    usuario() {
      return useUserStore().user;
    },
    saludo() {
      const nombre = (this.usuario?.nom_usuario || "").trim().split(/\s+/)[0];
      return nombre ? `¡Hola, ${nombre}! 👋` : "¡Hola! 👋";
    },
  },
  watch: {
    usuario(nuevo) {
      if (!nuevo) {
        this.nuevaConversacion();
        this.abierto = false;
      }
    },
  },
  methods: {
    renderMarkdown,
    abrir() {
      this.abierto = true;
      this.$nextTick(() => {
        this.$refs.entrada?.focus();
        this.scrollAbajo();
      });
    },
    cerrar() {
      this.abierto = false;
    },
    nuevaConversacion() {
      this.historial = [];
      this.texto = "";
    },
    onEnter(e) {
      if (e.shiftKey || e.isComposing) return;
      e.preventDefault();
      this.enviar();
    },
    quitarError() {
      const ultimo = this.historial[this.historial.length - 1];
      if (ultimo?.error) this.historial.pop();
    },
    async enviar(textoSugerido) {
      const contenido = (textoSugerido ?? this.texto).trim().slice(0, 1000);
      if (!contenido || this.cargando) return;

      this.quitarError();
      this.historial.push({ role: "user", content: contenido });
      if (textoSugerido === undefined) this.texto = "";
      await this.consultar();
    },
    async reintentar() {
      this.quitarError();
      await this.consultar();
    },
    async consultar() {
      this.cargando = true;
      this.scrollAbajo();
      try {
        const respuesta = await enviarMensaje(this.historial);
        this.historial.push({ role: "assistant", content: respuesta });
      } catch (error) {
        this.historial.push({
          role: "assistant",
          content: error?.isAxiosError
            ? mensajeError(error)
            : error?.message || mensajeError(error),
          error: true,
        });
      } finally {
        this.cargando = false;
        this.scrollAbajo();
        this.$nextTick(() => this.$refs.entrada?.focus());
      }
    },
    scrollAbajo() {
      this.$nextTick(() => {
        const lista = this.$refs.lista;
        if (lista) lista.scrollTop = lista.scrollHeight;
      });
    },
  },
};
</script>

<style lang="scss">
.chat-asistente__fab {
  position: fixed;
  right: calc(18px + env(safe-area-inset-right));
  bottom: calc(18px + env(safe-area-inset-bottom));
  z-index: 2000;
}

.chat-asistente__panel {
  position: fixed;
  right: calc(18px + env(safe-area-inset-right));
  bottom: calc(18px + env(safe-area-inset-bottom));
  width: 360px;
  height: min(560px, calc(100vh - 100px));
  z-index: 2000;
  border-radius: 12px;
  overflow: hidden;

  &--mobile {
    right: 0;
    left: 0;
    top: env(safe-area-inset-top);
    bottom: env(safe-area-inset-bottom);
    width: 100%;
    height: auto;
    border-radius: 0;
  }
}

.chat-asistente__header {
  background: $primary;
  color: #fff;
}

.chat-asistente__mensajes {
  overflow-y: auto;
  padding: 12px;
  background: #f5f6f8;
}

.chat-asistente__burbuja {
  max-width: 85%;
  padding: 8px 12px;
  margin-bottom: 8px;
  border-radius: 12px;
  word-wrap: break-word;
  overflow-wrap: anywhere;
  font-size: 14px;
  line-height: 1.4;

  &--user {
    margin-left: auto;
    background: $primary;
    color: #fff;
    border-bottom-right-radius: 4px;
  }

  &--assistant {
    margin-right: auto;
    background: #fff;
    color: #222;
    border-bottom-left-radius: 4px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  }

  &--error {
    background: #fdecea;
    color: $negative;
    border: 1px solid rgba($negative, 0.4);
  }
}

.chat-asistente__texto {
  white-space: pre-wrap;
}

.chat-asistente__markdown {
  p {
    margin: 0 0 6px;
  }
  p:last-child {
    margin-bottom: 0;
  }
  ul,
  ol {
    margin: 4px 0;
    padding-left: 20px;
  }
}

.chat-asistente-fade-enter-active,
.chat-asistente-fade-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.chat-asistente-fade-enter-from,
.chat-asistente-fade-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

.body--dark {
  .chat-asistente__panel {
    background: #1d1d1d;
  }
  .chat-asistente__mensajes {
    background: #121212;
  }
  .chat-asistente__burbuja--assistant {
    background: #2a2a2a;
    color: #eee;
  }
  .chat-asistente__burbuja--error {
    background: rgba($negative, 0.15);
    color: #ff8a80;
  }
}
</style>
