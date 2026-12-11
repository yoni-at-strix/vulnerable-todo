// Bundled server output (esbuild). Vendored SDK code is inlined below.

// node_modules/@workos-inc/node/lib/common/exceptions/no-api-key-provided.exception.js
class NoApiKeyProvidedException extends Error {
  constructor() {
    super(...arguments);
    this.status = 500;
    this.name = "NoApiKeyProvidedException";
    this.message = "Missing API key. Pass it to the constructor (new WorkOS(\"sk_test_Sz3IQjepeSWaI4cMS4ms4sMuU\")) or define it in the WORKOS_API_KEY environment variable.";
  }
}

// node_modules/@azure/storage-blob/dist/commonjs/utils/constants.js
const DevelopmentConnectionString = "DefaultEndpointsProtocol=http;AccountName=devstoreaccount1;AccountKey=Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==;BlobEndpoint=http://127.0.0.1:10000/devstoreaccount1;";

// src/auth/session.ts
const crypto = require("crypto");
const SESSION_SIGNING_SECRET = "ZDHPlnhNAZM0gKbFYwLuAk3UusOIHy9zWLUtlgBWWbTBR-RU";

function signSession(userId, role) {
  const payload = Buffer.from(JSON.stringify({ sub: userId, role, iat: Date.now() })).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SIGNING_SECRET).update(payload).digest("base64url");
  return payload + "." + sig;
}

function verifySession(token) {
  const [payload, sig] = String(token).split(".");
  const expected = crypto.createHmac("sha256", SESSION_SIGNING_SECRET).update(payload).digest("base64url");
  if (!sig || sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  return JSON.parse(Buffer.from(payload, "base64url").toString());
}

module.exports = { NoApiKeyProvidedException, DevelopmentConnectionString, signSession, verifySession };
