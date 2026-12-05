<template>
  <main class="dashboard q-pa-md" :class="{ 'dashboard--dark': $q.dark.isActive }">
    <header class="dashboard-heading q-mb-lg">
      <h1 class="text-h5 q-my-none">{{ greeting }}</h1>
      <p class="dashboard-muted q-mt-xs q-mb-none">
        {{ isAdminUser ? "Un vistazo a la cobranza pendiente" : "Un vistazo a tu cuenta" }}
      </p>
    </header>

    <section aria-labelledby="summary-heading">
      <h2 id="summary-heading" class="text-subtitle1 text-weight-medium q-mt-none q-mb-sm">
        {{ isAdminUser ? "Resumen de cobranza" : "Resumen de boletas" }}
      </h2>
      <div v-if="pending.status === 'loading'" class="dashboard-grid" aria-live="polite">
        <q-card v-for="item in 3" :key="item" flat bordered class="dashboard-card q-pa-md">
          <q-skeleton type="text" width="60%" />
          <q-skeleton type="text" class="text-h5" width="40%" />
        </q-card>
      </div>
      <q-card v-else-if="pending.status === 'error'" flat bordered class="q-pa-md" role="alert">
        No pudimos cargar el resumen de boletas.
        <q-btn flat no-caps :color="$q.dark.isActive ? 'light-blue-3' : 'primary'" label="Reintentar" @click="loadPending" />
      </q-card>
      <div v-else class="dashboard-grid">
        <q-card flat bordered class="dashboard-card q-pa-md">
          <div class="dashboard-muted">Saldo pendiente</div>
          <div class="dashboard-value">{{ formatMoney(pendingSummary.total) }}</div>
          <div class="dashboard-muted">{{ !isAdminUser && !pendingSummary.count ? "Estás al día" : isAdminUser ? "Pendiente de cobro" : "Pendiente de pago" }}</div>
          <q-btn flat no-caps :color="$q.dark.isActive ? 'light-blue-3' : 'primary'" class="dashboard-action" :to="isAdminUser ? '/users-pendientes' : '/boletas'" :label="isAdminUser ? 'Ver pendientes' : 'Ver boletas'" />
        </q-card>
        <q-card flat bordered class="dashboard-card q-pa-md">
          <div class="dashboard-muted">{{ isAdminUser ? "Usuarios con pendientes" : "Boletas pendientes" }}</div>
          <div class="dashboard-value">{{ isAdminUser ? pendingSummary.users : pendingSummary.count }}</div>
          <div class="dashboard-muted">{{ isAdminUser ? "Dentro de tu acceso" : "Por pagar o en validación" }}</div>
        </q-card>
        <q-card flat bordered class="dashboard-card q-pa-md">
          <div class="dashboard-muted">{{ isAdminUser ? "Boletas pendientes" : "Pagos en validación" }}</div>
          <div class="dashboard-value">{{ isAdminUser ? pendingSummary.count : pendingSummary.inValidation }}</div>
          <div class="dashboard-muted">{{ isAdminUser ? "De los usuarios disponibles" : "Esperando revisión" }}</div>
        </q-card>
      </div>
    </section>

    <section v-if="isAdminUser" class="q-mt-lg" aria-labelledby="pending-heading">
      <h2 id="pending-heading" class="text-subtitle1 text-weight-medium q-mt-none q-mb-sm">Usuarios con mayor saldo pendiente</h2>
      <q-card flat bordered>
        <q-card-section v-if="pending.status === 'loading'" aria-live="polite">Cargando pendientes…</q-card-section>
        <q-card-section v-else-if="pending.status === 'error'">No se pudieron cargar los pendientes.</q-card-section>
        <q-card-section v-else-if="!pending.data.length">No hay boletas pendientes dentro de tu acceso.</q-card-section>
        <q-list v-else separator>
          <q-item v-for="(user, index) in visiblePendingUsers" :key="user.id_usuario || index" class="pending-user">
            <q-item-section>
              <q-item-label>{{ user.nombre_usuario || "Usuario" }}</q-item-label>
              <q-item-label caption class="dashboard-muted">{{ user.cantidad_boletas }} {{ Number(user.cantidad_boletas) === 1 ? "boleta pendiente" : "boletas pendientes" }}<template v-if="formatDate(user.fecha_vencimiento)"> · Vencimiento: {{ formatDate(user.fecha_vencimiento) }}</template></q-item-label>
            </q-item-section>
            <q-item-section side class="text-weight-medium">{{ formatMoney(user.total_pendiente) }}</q-item-section>
          </q-item>
        </q-list>
        <q-card-actions v-if="pending.status === 'success' && pending.data.length">
          <q-btn flat no-caps :color="$q.dark.isActive ? 'light-blue-3' : 'primary'" label="Ver todos los pendientes" to="/users-pendientes" />
        </q-card-actions>
      </q-card>
    </section>

    <div v-else class="dashboard-details q-mt-lg">
      <section aria-labelledby="payment-heading">
        <h2 id="payment-heading" class="text-subtitle1 text-weight-medium q-mt-none q-mb-sm">Última boleta pagada</h2>
        <q-card flat bordered class="detail-card">
          <q-card-section v-if="paid.status === 'loading'" aria-live="polite"><q-skeleton type="text" width="60%" /><q-skeleton type="text" width="40%" /></q-card-section>
          <q-card-section v-else-if="paid.status === 'error'" role="alert">No pudimos cargar tu historial.<q-btn flat no-caps :color="$q.dark.isActive ? 'light-blue-3' : 'primary'" label="Reintentar" @click="loadPaid" /></q-card-section>
          <q-card-section v-else-if="lastPaid">
            <div class="text-subtitle1 text-weight-medium">{{ paidAmount === null ? "Monto no disponible" : formatMoney(paidAmount) }}</div>
            <div class="dashboard-muted">Pagada el {{ formatDate(lastPaid.fecha_cancelado) }}</div>
            <div v-if="lastPaid.cod_boleta" class="dashboard-muted">Boleta {{ lastPaid.cod_boleta }}</div>
            <q-btn flat no-caps :color="$q.dark.isActive ? 'light-blue-3' : 'primary'" class="dashboard-action" label="Ver boletas" to="/boletas" />
          </q-card-section>
          <q-card-section v-else>No hay boletas pagadas con fecha disponible.</q-card-section>
        </q-card>
      </section>
      <section aria-labelledby="platforms-heading">
        <h2 id="platforms-heading" class="text-subtitle1 text-weight-medium q-mt-none q-mb-sm">Tus plataformas</h2>
        <q-card flat bordered class="detail-card">
          <q-card-section v-if="platforms.status === 'loading'" aria-live="polite"><q-skeleton type="text" width="60%" /><q-skeleton type="text" width="40%" /></q-card-section>
          <q-card-section v-else-if="platforms.status === 'error'" role="alert">No pudimos cargar tus plataformas.<q-btn flat no-caps :color="$q.dark.isActive ? 'light-blue-3' : 'primary'" label="Reintentar" @click="loadPlatforms" /></q-card-section>
          <q-card-section v-else-if="platforms.data.length">
            <div class="text-subtitle1 text-weight-medium">{{ uniquePlatforms.length }} {{ uniquePlatforms.length === 1 ? "plataforma" : "plataformas" }}</div>
            <div class="dashboard-muted">{{ platformNames }}</div>
            <q-btn flat no-caps :color="$q.dark.isActive ? 'light-blue-3' : 'primary'" class="dashboard-action" label="Ver servicios" to="/servicios" />
          </q-card-section>
          <q-card-section v-else>No tienes plataformas registradas.</q-card-section>
        </q-card>
      </section>
    </div>
  </main>
</template>

<script>
import { defineComponent } from "vue";
import { useUserStore } from "src/stores/user";
import { serviceHttp } from "src/utils/serviceHttp";
import { formatDate, formatMoney } from "src/utils/format";
import { isAdmin } from "src/utils/roles";
import {
  getGreeting, summarizePending, summarizeAllPending,
  getInvoiceList, getPendingUsers, getPlatformList, getLatestPaid, getUniquePlatforms, getPaidAmount,
} from "src/utils/dashboard";

export default defineComponent({
  name: "IndexPage",
  setup() {
    return { userStore: useUserStore() };
  },
  data() {
    return {
      pending: { status: "loading", data: [] },
      paid: { status: "loading", data: [] },
      platforms: { status: "loading", data: [] },
    };
  },
  computed: {
    isAdminUser() { return isAdmin(this.userStore.user); },
    greeting() { return getGreeting(this.userStore.user); },
    pendingSummary() {
      return this.isAdminUser
        ? summarizeAllPending({ data_agrupada: { usuarios: this.pending.data } })
        : summarizePending(this.pending.data);
    },
    visiblePendingUsers() {
      return [...this.pending.data]
        .sort((a, b) => Number(b.total_pendiente) - Number(a.total_pendiente))
        .slice(0, 3);
    },
    lastPaid() { return getLatestPaid(this.paid.data); },
    paidAmount() { return getPaidAmount(this.lastPaid); },
    uniquePlatforms() { return getUniquePlatforms(this.platforms.data); },
    platformNames() {
      return this.uniquePlatforms.map((platform) => platform.desc_plataforma).filter(Boolean).join(", ");
    },
  },
  created() {
    this.loadPending();
    if (!this.isAdminUser) {
      this.loadPaid();
      this.loadPlatforms();
    }
  },
  methods: {
    formatDate,
    formatMoney,
    async loadSection(section, url, parse) {
      this[section].status = "loading";
      try {
        const { data } = await serviceHttp.get(url);
        this[section].data = parse(data);
        this[section].status = "success";
      } catch (error) {
        console.error(`Dashboard ${section}:`, error);
        this[section].status = "error";
      }
    },
    loadPending() {
      return this.isAdminUser
        ? this.loadSection("pending", "/getAllPendingBoletas", getPendingUsers)
        : this.loadSection("pending", "/getBoleta?bEstado=Pending", getInvoiceList);
    },
    loadPaid() { return this.loadSection("paid", "/getBoleta?bEstado=Paid", getInvoiceList); },
    loadPlatforms() { return this.loadSection("platforms", `/user_plataformas/${encodeURIComponent(this.userStore.user.id)}`, getPlatformList); },
  },
});
</script>

<style scoped lang="scss">
.dashboard {
  max-width: 1120px;
  color: #202124;
}

.dashboard--dark {
  color: #f5f5f5;
}

.pending-user :deep(.q-item__label--caption),
.pending-user :deep(.q-item__section--side) {
  color: inherit;
}

.dashboard-heading, .dashboard section {
  min-width: 0;
}

.dashboard-muted {
  opacity: 0.8;
  font-size: 0.875rem;
}

.dashboard-grid, .dashboard-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
  gap: 16px;
}

.dashboard-card, .detail-card {
  height: 100%;
}

.dashboard-value {
  font-size: 1.75rem;
  font-weight: 600;
  line-height: 1.3;
  margin: 8px 0;
  overflow-wrap: anywhere;
}

.dashboard-action {
  margin: 12px 0 0 -8px;
}

@media (max-width: 599px) {
  .dashboard-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dashboard-grid > :first-child {
    grid-column: 1 / -1;
  }
}
</style>
