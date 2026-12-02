import type { Request, Response } from "express";
import { addClient } from "../service/sse.service";

export function open(_req: Request, res: Response) {
  addClient(res);
}
