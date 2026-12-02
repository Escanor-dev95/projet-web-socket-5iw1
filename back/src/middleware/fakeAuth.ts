import type { NextFunction, Request, Response } from "express";
import type { Role } from "@prisma/client";
import { prisma } from "../db";

declare global {
  namespace Express {
    interface Request {
      user?: { id: number; username: string; role: Role };
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const raw = req.header("x-user-id") ?? req.query.userId;
  const id = Number(raw);
  if (!Number.isInteger(id)) {
    res.status(401).json({ error: "Non connecté" });
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, username: true, role: true },
  });
  if (!user) {
    res.status(401).json({ error: "Non connecté" });
    return;
  }
  req.user = user;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== "ADMIN") {
    res.status(403).json({ error: "Réservé à l'admin" });
    return;
  }
  next();
}
