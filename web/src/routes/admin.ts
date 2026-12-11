import { timingSafeEqual } from "node:crypto";

import { Router } from "express";

import { issueSession, requireAdmin } from "../lib/session.js";
import { writeTodos } from "../store.js";

export const adminRouter = Router();

adminRouter.post("/login", (req, res) => {
  const expected = process.env.ADMIN_PASSWORD;
  const supplied = String(req.body?.password ?? "");
  if (
    !expected ||
    supplied.length !== expected.length ||
    !timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))
  ) {
    res.status(401).json({ error: "invalid credentials" });
    return;
  }
  res.json({ token: issueSession("admin", "admin") });
});

// Wipes every todo. Used to reset shared demo boards.
adminRouter.post("/reset", requireAdmin, (_req, res) => {
  writeTodos([]);
  res.status(204).end();
});
