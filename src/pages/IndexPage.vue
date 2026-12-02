<template>
  <div class="q-pa-md dashboard">
    <div class="q-pl-sm q-mb-md">
      <div class="text-h5">{{ greeting }}</div>
      <div class="text-caption text-grey-7">Este es el resumen de tu cuenta</div>
    </div>

    <q-card flat bordered class="dashboard-summary">
      <q-card-section v-if="loading">
        <q-skeleton type="text" width="40%" />
        <q-skeleton type="text" class="text-h5" width="60%" />
        <q-skeleton type="QBtn" class="q-mt-md" />
      </q-card-section>

      <q-card-section v-else-if="failed" class="row items-center no-wrap">
        <q-icon name="cloud_off" size="32px" color="grey-6" class="q-mr-md" />
        <div class="col">No pudimos cargar tus boletas.</div>
        <q-btn flat color="primary" label="Reintentar" @click="load" />
      </q-card-section>

      <q-card-section v-else-if="card" class="row items-center q-gutter-y-md">
        <q-icon
          :name="card.icon"
          size="40px"
          :color="card.color"
          class="q-mr-md"
        />
        <div class="col summary-text">
          <div class="text-caption text-grey-7">{{ card.title }}</div>
          <div class="text-h5 text-weight-bold">{{ card.amount }}</div>
          <div v-if="card.note" class="text-caption text-orange-9">
            {{ card.note }}
          </div>
        </div>
        <q-btn
          color="primary"
          no-caps
          :icon="card.buttonIcon"
          :label="card.button"
          :to="card.route"
        />
      </q-card-section>

      <q-card-section v-else class="row items-center no-wrap">
        <q-icon name="check_circle" size="40px" color="green-7" class="q-mr-md" />
        <div class="col">
          <div class="text-subtitle1 text-weight-medium">Estás al día</div>
          <div class="text-caption text-grey-7">{{ upToDateText }}</div>
        </div>
      </q-card-section>
    </q-card>
  </div>
</template>

<script>
import { defineComponent } from "vue";
import { useUserStore } from "src/stores/user";
import { serviceHttp } from "src/utils/serviceHttp";
import { formatMoney } from "src/utils/format";
import { isAdmin } from "src/utils/roles";
import {
  getGreeting,
  summarizePending,
  summarizeAllPending,
} from "src/utils/dashboard";

function plural(count, one, many) {
  return count === 1 ? `1 ${one}` : `${count} ${many}`;
}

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
      allPending: summarizeAllPending(null),
    };
  },
  computed: {
    isAdminUser() {
      return isAdmin(this.userStore.user);
    },
    greeting() {
      return getGreeting(this.userStore.user);
    },
    upToDateText() {
      return this.isAdminUser
        ? "Nadie tiene boletas pendientes."
        : "No tienes boletas pendientes.";
    },
    // Null when there is nothing pending: the card then says "Estás al día"
    card() {
      if (this.isAdminUser) return this.adminCard();
      return this.clientCard();
    },
  },
  created() {
    this.load();
  },
  methods: {
    clientCard() {
      const { count, total, inValidation } = this.summary;
      if (!count) return null;

      return {
        icon: "receipt_long",
        color: "orange-8",
        title: plural(count, "boleta pendiente", "boletas pendientes"),
        amount: formatMoney(total),
        note: inValidation
          ? plural(inValidation, "pago en validación", "pagos en validación")
          : "",
        button: "Ver boletas",
        buttonIcon: "payments",
        route: "/boletas",
      };
    },
    adminCard() {
      const { users, count, total } = this.allPending;
      if (!count) return null;

      return {
        icon: "request_quote",
        color: "orange-8",
        title: `${plural(count, "boleta pendiente", "boletas pendientes")} de ${plural(users, "usuario", "usuarios")}`,
        amount: formatMoney(total),
        note: "",
        button: "Ver pendientes",
        buttonIcon: "history",
        route: "/users-pendientes",
      };
    },
    async load() {
      this.loading = true;
      this.failed = false;

      try {
        if (this.isAdminUser) {
          const { data } = await serviceHttp.get("/getAllPendingBoletas");
          this.allPending = summarizeAllPending(data);
        } else {
          const { data } = await serviceHttp.get("/getBoleta?bEstado=Pending");
          // "No se encontraron boletas" comes as ok:false with an empty list
          this.summary = summarizePending(data?.data);
        }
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
</style>
