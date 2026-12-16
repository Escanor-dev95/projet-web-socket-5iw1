import type { Request, Response } from "express";
import { addClient } from "../service/sse.service";
import { sendMissed } from "../service/notification.service";
import { sendDashboard } from "../service/dashboard.service";

export async function open(req: Request, res: Response) {
  const user = req.user!;
  const session = req.session!;
  const closeStream = () => res.end();
  addClient(res, user);
  session.connections.add(closeStream);
  res.on("close", () => {
    session.connections.delete(closeStream);
    void sendDashboard();
  });

  const lastEventId = Number(req.header("last-event-id"));
  if (lastEventId > 0) {
    await sendMissed(user.id, res, lastEventId);
  }

  await sendDashboard();
}
