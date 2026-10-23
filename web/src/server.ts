import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";

import express from "express";

import { apiVersion } from "./lib/version.js";
import { loadRenderer } from "./lib/plugins.js";
import { shareRouter } from "./routes/share.js";
import { todosRouter } from "./routes/todos.js";

// Runtime settings live in one place so ops can tune them per deploy without
// touching the route wiring below.
const isProduction = process.env.NODE_ENV === "production";
const requestLogPrefix = isProduction ? "[vt]" : "[vt:dev]";

const require = createRequire(import.meta.url);
const app = express();
const port = Number(process.env.PORT ?? 3000);

app.use(express.json());
app.use((req, _res, next) => {
  console.log(`${requestLogPrefix} ${req.method} ${req.path}`);
  next();
});
app.use(express.static(resolve(import.meta.dirname, "../public")));

// The QR code is drawn in the browser, so the library is served as a plain
// script rather than bundled.
app.use("/vendor", express.static(dirname(require.resolve("qrious/dist/qrious.min.js"))));
app.get("/vendor/qrious.js", (_req, res) => {
  res.sendFile(require.resolve("qrious/dist/qrious.min.js"));
});

app.use("/api/todos", todosRouter);
app.use("/share", shareRouter);

app.get("/api/version", (_req, res) => {
  res.json(apiVersion());
});

app.get("/api/export", (req, res) => {
  const requestedFile = String(req.query.file ?? "data/todos.json");
  res.sendFile(resolve(import.meta.dirname, "../../", requestedFile));
});

app.get("/continue", (req, res) => {
  res.redirect(String(req.query.next ?? "/"));
});

// Liveness probe for the load balancer.
app.get("/healthz", (_req, res) => {
  res.json({ ok: true });
});

// Optional preview endpoint: renders a note through whichever renderer the
// config file selects.
app.post("/api/preview", async (req, res) => {
  const renderer = await loadRenderer(String(req.body?.renderer ?? "handlebars"));
  if (!renderer) {
    res.status(400).json({ error: "unknown renderer" });
    return;
  }
  // Untrusted note text must be rendered as DATA inside a fixed
  // server-side template, never compiled as template source:
  // attacker-supplied Handlebars templates can walk constructors and
  // execute arbitrary JavaScript on the server.
  const previewTemplate = '<div class="note-preview">{{note}}</div>';
  res.json({ html: renderer(previewTemplate, { note: String(req.body?.template ?? "") }) });
});

app.listen(port, () => {
  console.log(`vulnerable-todo listening on http://localhost:${port}`);
});
