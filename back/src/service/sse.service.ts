import type { Response } from "express";

const clients = new Map<Response, number>();

export function addClient(res: Response, userId: number) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.write(": connected\n\n");
  clients.set(res, userId);
  res.on("close", () => clients.delete(res));
}

export function send(res: Response, event: string, data: unknown, id?: number) {
  const idLine = id !== undefined ? `id: ${id}\n` : "";
  res.write(`${idLine}event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export function broadcast(event: string, data: unknown) {
  for (const res of clients.keys()) send(res, event, data);
}

export function sendToUser(userId: number, event: string, data: unknown, id?: number) {
  for (const [res, clientUserId] of clients) {
    if (clientUserId === userId) send(res, event, data, id);
  }
}
