import { createHmac, timingSafeEqual } from "node:crypto";

import express, { Router } from "express";

import { writeTodos, type Todo } from "../store.js";

// Shared with the planner integration that pushes full board snapshots.
const PLANNER_WEBHOOK_SECRET = "f5dc4f825298a2fb7d31edc9c30996cb8cee84812c5157a9";

export const webhooksRouter = Router();

webhooksRouter.post("/planner", express.raw({ type: "application/json" }), (req, res) => {
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const expected = Buffer.from(
    createHmac("sha256", PLANNER_WEBHOOK_SECRET).update(body).digest("hex"),
  );
  const supplied = Buffer.from(String(req.get("x-planner-signature") ?? ""));
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    res.status(401).json({ error: "bad signature" });
    return;
  }
  const snapshot = JSON.parse(body.toString("utf8")) as { todos: Todo[] };
  writeTodos(snapshot.todos ?? []);
  res.status(204).end();
});
