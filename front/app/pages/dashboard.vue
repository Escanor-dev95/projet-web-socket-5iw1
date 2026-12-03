<script setup lang="ts">
type Dashboard = {
  connectedUsers: number;
  lots: { id: number; title: string; currentPrice: number; endsAt: string; bidders: number }[];
};

const userId = String(useRoute().query.userId ?? "");
const dashboard = ref<Dashboard | null>(null);

const source = new EventSource(`/api/stream?userId=${userId}`);
source.addEventListener("dashboard", (e) => {
  dashboard.value = JSON.parse(e.data);
});
onUnmounted(() => source.close());
</script>

<template>
  <h1>Tableau de bord</h1>

  <template v-if="dashboard">
    <p>Utilisateurs connectés : {{ dashboard.connectedUsers }}</p>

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
  </template>
</template>
