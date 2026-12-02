import path from "node:path";
import express from "express";
import { lotRouter } from "./route/lot.route";
import { notificationRouter } from "./route/notification.route";
import { restoreTimers } from "./service/lot.service";
import { newsRouter } from "./route/news.route";
import { streamRouter } from "./route/stream.route";

const app = express();
app.use(express.json());

app.use("/api/lots", lotRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/stream", streamRouter);
app.use("/api/news", newsRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Route inconnue" });
});

app.use(express.static("public"));
app.use((_req, res) => {
  res.sendFile(path.resolve("public/index.html"));
});

app.listen(3000, async () => {
  console.log("Serveur démarré");
  const count = await restoreTimers();
  console.log(`${count} lot(s) ouvert(s) reprogrammé(s)`);
});
