import { createHmac, timingSafeEqual } from "node:crypto";

import type { NextFunction, Request, Response } from "express";

export interface Session {
  sub: string;
  role: "admin" | "user";
  exp: number;
}

const SESSION_SECRET = process.env.SESSION_SECRET ?? "CNTDkLKiWtl8YdtgyNil5W4P-wZ7HL65T1gH9bvkpOM";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function sign(payload: string): string {
  return createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
}

export function issueSession(sub: string, role: Session["role"]): string {
  const payload = Buffer.from(
    JSON.stringify({ sub, role, exp: Date.now() + SESSION_TTL_MS }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readSession(req: Request): Session | null {
  const header = req.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session;
  return session.exp > Date.now() ? session : null;
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (readSession(req)?.role !== "admin") {
    res.status(401).json({ error: "admin session required" });
    return;
  }
  next();
}
