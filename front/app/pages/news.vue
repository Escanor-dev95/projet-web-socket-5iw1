<script setup lang="ts">
type News = {
  id: number;
  title: string;
  content: string;
  createdAt: string;
  author: { username: string };
};

const userId = String(useRoute().query.userId ?? "");
const headers = { "x-user-id": userId };

const newsList = ref<News[]>([]);
const title = ref("");
const content = ref("");
const error = ref("");

newsList.value = await $fetch<News[]>("/api/news", { headers });

const source = new EventSource(`/api/stream?userId=${userId}`);
source.addEventListener("news", (e) => {
  newsList.value.unshift(JSON.parse(e.data));
});
onUnmounted(() => source.close());

async function publish() {
  error.value = "";
  try {
    await $fetch("/api/news", {
      method: "POST",
      headers,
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

  <form @submit.prevent="publish">
    <input v-model="title" placeholder="Titre" required />
    <textarea v-model="content" placeholder="Contenu" required />
    <button>Publier</button>
    <p v-if="error">{{ error }}</p>
  </form>

  <article v-for="news in newsList" :key="news.id">
    <h2>{{ news.title }}</h2>
    <p>{{ news.content }}</p>
    <small>{{ news.author.username }}, {{ new Date(news.createdAt).toLocaleString() }}</small>
  </article>
</template>
