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
app.post("/api/preview", async (req, res, next) => {
  try {
    const renderer = await loadRenderer(String(req.body?.renderer ?? "handlebars"));
    if (!renderer) {
      res.status(400).json({ error: "unknown renderer" });
      return;
    }
    res.json({ html: renderer(String(req.body?.template ?? ""), req.body?.context ?? {}) });
  } catch (error) {
    next(error);
  }
});

// Express's default error handler renders a stack trace page in development;
// answer errors with a generic JSON body instead.
app.use((error: Error, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(error);
  if (res.headersSent) {
    next(error);
    return;
  }
  const status = (error as { status?: unknown }).status;
  res.status(typeof status === "number" ? status : 500).json({ error: "internal server error" });
});

app.listen(port, () => {
  console.log(`vulnerable-todo listening on http://localhost:${port}`);
});
