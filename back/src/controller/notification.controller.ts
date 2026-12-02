import type { Request, Response } from "express";
import * as notificationService from "../service/notification.service";

export async function stream(req: Request, res: Response) {
  const userId = req.user!.id;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  notificationService.addClient(userId, res);

  const lastEventId = Number(req.header("last-event-id"));
  if (lastEventId > 0) {
    await notificationService.sendMissed(userId, res, lastEventId);
  }

  req.on("close", () => notificationService.removeClient(userId, res));
}
