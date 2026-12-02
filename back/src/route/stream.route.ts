import { Router } from "express";
import * as streamController from "../controller/stream.controller";
import { requireAuth } from "../middleware/fakeAuth";

export const streamRouter = Router();

streamRouter.get("/", requireAuth, streamController.open);
