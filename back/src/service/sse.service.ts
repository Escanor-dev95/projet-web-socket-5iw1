import type { Response } from "express";
import type { Role } from "@prisma/client";

type Client = { id: number; role: Role };

const clients = new Map<Response, Client>();

export function addClient(res: Response, user: Client) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.write(": connected\n\n");
  clients.set(res, user);

  const heartbeat = setInterval(() => {
    if (!res.writableEnded) res.write(": ping\n\n");
  }, 15_000);
  res.on("close", () => {
    clearInterval(heartbeat);
    clients.delete(res);
  });
}

export function send(res: Response, event: string, data: unknown, id?: number) {
  if (res.writableEnded || res.destroyed) return;
  const idLine = id !== undefined ? `id: ${id}\n` : "";
  res.write(`${idLine}event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export function broadcast(event: string, data: unknown) {
  for (const res of clients.keys()) send(res, event, data);
}

export function sendToUser(userId: number, event: string, data: unknown, id?: number) {
  for (const [res, user] of clients) {
    if (user.id === userId) send(res, event, data, id);
  }
}

export function sendToAdmins(event: string, data: unknown) {
  for (const [res, user] of clients) {
    if (user.role === "ADMIN") send(res, event, data);
  }
}

export function countConnectedUsers() {
  const ids = new Set([...clients.values()].map((user) => user.id));
  return ids.size;
}
