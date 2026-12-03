import type { Request, Response } from "express";
import { addClient } from "../service/sse.service";
import { sendMissed } from "../service/notification.service";

export async function open(req: Request, res: Response) {
  const userId = req.user!.id;
  addClient(res, userId);

  const lastEventId = Number(req.header("last-event-id"));
  if (lastEventId > 0) {
    await sendMissed(userId, res, lastEventId);
  }
}
