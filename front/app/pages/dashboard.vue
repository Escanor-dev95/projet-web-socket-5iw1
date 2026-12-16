<script setup lang="ts">
definePageMeta({ middleware: "admin" });

type Dashboard = {
  connectedUsers: number;
  lots: { id: number; title: string; currentPrice: number; endsAt: string; bidders: number }[];
};

const user = useAuthUser();
const dashboard = ref<Dashboard | null>(null);

const source = user.value?.role === "ADMIN" ? new EventSource("/api/stream") : undefined;
source?.addEventListener("dashboard", (e) => {
  dashboard.value = JSON.parse(e.data);
});
onUnmounted(() => source?.close());
</script>

<template>
  <h1>Tableau de bord</h1>

  <p v-if="!user"><NuxtLink to="/login">Se connecter</NuxtLink> pour accéder au tableau de bord.</p>
  <p v-else-if="user.role !== 'ADMIN'">Réservé à l’admin.</p>

  <template v-else-if="dashboard">
    <p>Utilisateurs connectés : {{ dashboard.connectedUsers }}</p>

    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Vente en cours</th>
            <th>Prix courant</th>
            <th>Enchérisseurs dans la salle</th>
            <th>Fin</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="lot in dashboard.lots" :key="lot.id">
            <td>{{ lot.title }}</td>
            <td>{{ (lot.currentPrice / 100).toFixed(2) }} €</td>
            <td>{{ lot.bidders }}</td>
            <td>{{ new Date(lot.endsAt).toLocaleTimeString() }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </template>
</template>
