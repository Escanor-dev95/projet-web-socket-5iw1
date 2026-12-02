import type { Request, Response } from "express";
import * as newsService from "../service/news.service";

export async function list(_req: Request, res: Response) {
  res.json(await newsService.listNews());
}

export async function create(req: Request, res: Response) {
  const { title, content } = req.body ?? {};
  if (typeof title !== "string" || title.trim() === "") {
    res.status(400).json({ error: "Le titre est obligatoire" });
    return;
  }
  if (typeof content !== "string" || content.trim() === "") {
    res.status(400).json({ error: "Le contenu est obligatoire" });
    return;
  }
  const news = await newsService.createNews(title.trim(), content.trim(), req.user!.id);
  res.status(201).json(news);
}
