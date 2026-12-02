import { Router } from "express";
import * as lotController from "../controller/lot.controller";
import { requireAdmin, requireAuth } from "../middleware/fakeAuth";

export const lotRouter = Router();

lotRouter.get("/", lotController.list);
lotRouter.get("/:id", lotController.detail);
lotRouter.post("/", requireAuth, requireAdmin, lotController.create);
lotRouter.post("/:id/open", requireAuth, requireAdmin, lotController.open);
