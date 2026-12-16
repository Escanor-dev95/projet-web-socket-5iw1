<script setup lang="ts">
type News = {
  id: number;
  title: string;
  content: string;
  createdAt: string;
  author: { username: string };
};

const user = useAuthUser();

const newsList = ref<News[]>([]);
const title = ref("");
const content = ref("");
const error = ref("");

if (user.value) newsList.value = await $fetch<News[]>("/api/news");

const source = user.value ? new EventSource("/api/stream") : undefined;
source?.addEventListener("news", (e) => {
  newsList.value.unshift(JSON.parse(e.data));
});
onUnmounted(() => source?.close());

async function publish() {
  error.value = "";
  try {
    await $fetch("/api/news", {
      method: "POST",
      body: { title: title.value, content: content.value },
    });
    title.value = "";
    content.value = "";
  } catch (e: any) {
    error.value = e.data?.error ?? "Erreur";
  }
}
</script>

<template>
  <h1>Actualités</h1>

  <p v-if="!user"><NuxtLink to="/login">Se connecter</NuxtLink> pour consulter les actualités.</p>

  <form v-if="user?.role === 'ADMIN'" @submit.prevent="publish">
    <input v-model="title" placeholder="Titre" required />
    <textarea v-model="content" placeholder="Contenu" required />
    <button>Publier</button>
    <p v-if="error">{{ error }}</p>
  </form>

  <template v-if="user">
    <article v-for="news in newsList" :key="news.id">
      <h2>{{ news.title }}</h2>
      <p>{{ news.content }}</p>
      <small>{{ news.author.username }}, {{ new Date(news.createdAt).toLocaleString() }}</small>
    </article>
  </template>
</template>
