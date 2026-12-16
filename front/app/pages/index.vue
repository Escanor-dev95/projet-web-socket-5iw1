<script setup lang="ts">
  const user = useAuthUser();
</script>

<template>
  <h1>Enchères en direct</h1>
  <NuxtLink to="/login">{{ user ? "Mon compte" : "Se connecter" }}</NuxtLink>
</template>
