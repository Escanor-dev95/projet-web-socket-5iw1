import type { Request, Response } from "express";
import { LotStatus } from "@prisma/client";
import * as lotService from "../service/lot.service";

export async function create(req: Request, res: Response) {
  const { title, description, imageUrl, startingPrice, durationSec } = req.body ?? {};

  if (typeof title !== "string" || title.trim() === "") {
    res.status(400).json({ error: "Le titre est obligatoire" });
    return;
  }
  if (!Number.isInteger(startingPrice) || startingPrice <= 0) {
    res.status(400).json({ error: "Le prix de départ doit être un entier positif (en centimes)" });
    return;
  }
  if (!Number.isInteger(durationSec) || durationSec <= 0) {
    res.status(400).json({ error: "La durée doit être un entier positif (en secondes)" });
    return;
  }

  const lot = await lotService.createLot(
    {
      title: title.trim(),
      description: typeof description === "string" ? description : undefined,
      imageUrl: typeof imageUrl === "string" ? imageUrl : undefined,
      startingPrice,
      durationSec,
    },
    req.user!.id,
  );
  res.status(201).json(lot);
}

export async function list(req: Request, res: Response) {
  const status = req.query.status;
  if (status !== undefined && !Object.values(LotStatus).includes(status as LotStatus)) {
    res.status(400).json({ error: "Statut invalide" });
    return;
  }
  res.json(await lotService.listLots(status as LotStatus | undefined));
}

export async function detail(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Identifiant invalide" });
    return;
  }

  const lot = await lotService.getLot(id);
  if (!lot) {
    res.status(404).json({ error: "Lot introuvable" });
    return;
  }
  res.json(lot);
}

export async function open(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Identifiant invalide" });
    return;
  }

  const lot = await lotService.getLot(id);
  if (!lot) {
    res.status(404).json({ error: "Lot introuvable" });
    return;
  }
  if (lot.status !== LotStatus.PENDING) {
    res.status(409).json({ error: "Ce lot a déjà été ouvert" });
    return;
  }
  res.json(await lotService.openLot(lot));
}
