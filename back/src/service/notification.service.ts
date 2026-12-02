import type { Response } from "express";
import type { NotificationType, Prisma } from "@prisma/client";
import { prisma } from "../db";
import { send, sendToUser } from "./sse.service";

export async function sendMissed(userId: number, res: Response, lastEventId: number) {
  const missed = await prisma.notification.findMany({
    where: { userId, id: { gt: lastEventId } },
    orderBy: { id: "asc" },
  });
  missed.forEach((notification) => send(res, "notification", notification, notification.id));
}

export async function notify(userId: number, type: NotificationType, payload: Prisma.InputJsonValue) {
  const notification = await prisma.notification.create({
    data: { userId, type, payload },
  });
  sendToUser(userId, "notification", notification, notification.id);
}
