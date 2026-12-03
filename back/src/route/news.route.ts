import { Router } from "express";
import * as newsController from "../controller/news.controller";
import { requireAdmin, requireAuth } from "../middleware/fakeAuth";

export const newsRouter = Router();

newsRouter.get("/", requireAuth, newsController.list);
newsRouter.post("/", requireAuth, requireAdmin, newsController.create);
