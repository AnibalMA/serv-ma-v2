<template>
  <div class="q-pa-md dashboard">
    <div class="q-pl-sm q-mb-md">
      <div class="text-h5">{{ greeting }}</div>
      <div class="text-caption text-grey-7">Este es el resumen de tu cuenta</div>
    </div>

    <q-card v-if="!isAdminUser" flat bordered class="dashboard-summary">
      <q-card-section v-if="loading">
        <q-skeleton type="text" width="40%" />
        <q-skeleton type="text" class="text-h5" width="60%" />
        <q-skeleton type="QBtn" class="q-mt-md" />
      </q-card-section>

      <q-card-section v-else-if="failed" class="row items-center no-wrap">
        <q-icon name="cloud_off" size="32px" color="grey-6" class="q-mr-md" />
        <div class="col">No pudimos cargar tus boletas.</div>
        <q-btn flat color="primary" label="Reintentar" @click="loadPending" />
      </q-card-section>

      <q-card-section v-else-if="summary.count" class="row items-center q-gutter-y-md">
        <q-icon name="receipt_long" size="40px" color="orange-8" class="q-mr-md" />
        <div class="col summary-text">
          <div class="text-caption text-grey-7">
            {{ pendingLabel }}
          </div>
          <div class="text-h5 text-weight-bold">
            {{ formatMoney(summary.total) }}
          </div>
          <div v-if="summary.inValidation" class="text-caption text-orange-9">
            {{ validationLabel }}
          </div>
        </div>
        <q-btn
          color="primary"
          no-caps
          icon="payments"
          label="Ver boletas"
          to="/boletas"
        />
      </q-card-section>

      <q-card-section v-else class="row items-center no-wrap">
        <q-icon name="check_circle" size="40px" color="green-7" class="q-mr-md" />
        <div class="col">
          <div class="text-subtitle1 text-weight-medium">Estás al día</div>
          <div class="text-caption text-grey-7">No tienes boletas pendientes.</div>
        </div>
      </q-card-section>
    </q-card>

    <div class="text-subtitle2 text-grey-7 q-mt-lg q-mb-sm q-pl-sm">
      Accesos rápidos
    </div>
    <div class="row q-col-gutter-md">
      <div v-for="link in quickLinks" :key="link.route" class="col-6 col-sm-4 col-md-3">
        <q-btn
          :to="link.route"
          :icon="link.icon"
          :label="link.label"
          stack
          no-caps
          outline
          color="primary"
          class="full-width dashboard-link"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { defineComponent } from "vue";
import { useUserStore } from "src/stores/user";
import { serviceHttp } from "src/utils/serviceHttp";
import { formatMoney } from "src/utils/format";
import { isAdmin } from "src/utils/roles";
import { getGreeting, summarizePending, getQuickLinks } from "src/utils/dashboard";

export default defineComponent({
  name: "IndexPage",
  setup() {
    return { userStore: useUserStore() };
  },
  data() {
    return {
      loading: false,
      failed: false,
      summary: summarizePending([]),
    };
  },
  computed: {
    isAdminUser() {
      return isAdmin(this.userStore.user);
    },
    greeting() {
      return getGreeting(this.userStore.user);
    },
    quickLinks() {
      return getQuickLinks(this.userStore.rols);
    },
    pendingLabel() {
      const count = this.summary.count;
      return count === 1 ? "1 boleta pendiente" : `${count} boletas pendientes`;
    },
    validationLabel() {
      const count = this.summary.inValidation;
      return count === 1
        ? "1 pago en validación"
        : `${count} pagos en validación`;
    },
  },
  created() {
    if (!this.isAdminUser) this.loadPending();
  },
  methods: {
    formatMoney,
    async loadPending() {
      this.loading = true;
      this.failed = false;

      try {
        const { data } = await serviceHttp.get("/getBoleta?bEstado=Pending");
        // "No se encontraron boletas" comes as ok:false with an empty list
        this.summary = summarizePending(data?.data);
      } catch (error) {
        console.error(error);
        this.failed = true;
      } finally {
        this.loading = false;
      }
    },
  },
});
</script>

<style scoped lang="scss">
.dashboard {
  max-width: 900px;
}

.dashboard-summary {
  max-width: 560px;
}

// The button moves under the amount when the screen is too narrow
.summary-text {
  min-width: 140px;
}

.dashboard-link {
  min-height: 88px;
}
</style>
