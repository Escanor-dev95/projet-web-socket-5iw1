import { Router } from "express";
import * as notificationController from "../controller/notification.controller";
import { requireAuth } from "../middleware/fakeAuth";

export const notificationRouter = Router();

notificationRouter.get("/stream", requireAuth, notificationController.stream);
