import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";

const port = process.env.SMOKE_PORT ?? "3188";
const origin = `http://127.0.0.1:${port}`;
const api = origin + "/api/v1/auth/";
const accessToken = "server-only-test-token";
const account = { id: "01", fullName: "Test User", email: "test@example.com", roles: [] };
const calls = [];

const backend = createServer(async (request, response) => {
  const action = request.url.split("/").at(-1);
  let body = "";
  for await (const chunk of request) body += chunk;
  calls.push({ action, authorization: request.headers.authorization, body });

  let data;
  switch (action) {
    case "login":
      data = JSON.parse(body).password === "temporary"
        ? { passwordChangeRequired: true }
        : { passwordChangeRequired: false, accessToken, refreshToken: "must-not-leak" };
      break;
    case "me":
      response.setHeader("Content-Type", "application/json");
      response.end(JSON.stringify(account));
      return;
    case "register":
      data = "Registered";
      break;
    case "setNewPasswordUsingDefaultPassword":
      data = "Password changed";
      break;
    default:
      data = null;
  }

  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify({ statusCode: 200, message: "OK", data }));
});

backend.listen(0, "127.0.0.1");
await once(backend, "listening");
const next = spawn(process.execPath, [
  "node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", port,
], {
  stdio: "inherit",
  env: {
    ...process.env,
    APP_ORIGIN: origin,
    BACKEND_URL: `http://127.0.0.1:${backend.address().port}`,
  },
});

function post(action, body, headers = {}) {
  return fetch(api + action, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { Origin: origin, "Content-Type": "application/json", ...headers },
  });
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt++) {
    if (next.exitCode !== null) throw new Error("Next.js exited before becoming ready.");
    const signup = await fetch(origin + "/signup").catch(() => null);
    if (signup?.ok) {
      assert.match(await signup.text(), /Create your dealership account/);
      ready = true;
      break;
    }
    await delay(250);
  }
  assert.ok(ready, "Next.js must be ready before running the smoke test");

  const loginRoute = await fetch(origin + "/login?activate=1");
  assert.equal(loginRoute.status, 200);

  const anonymous = await fetch(api + "me");
  assert.equal(anonymous.status, 401);
  assert.equal((await post("login", {}, { Origin: "https://other.example.com" })).status, 403);
  assert.equal((await post("refresh", {})).status, 404);
  assert.equal(calls.length, 0, "Rejected requests must not reach Spring Boot");

  const enrollment = { dealershipName: "Test Motors", email: account.email };
  assert.equal((await post("register", enrollment)).status, 200);
  assert.deepEqual(JSON.parse(calls.at(-1).body), enrollment);

  const activationRequired = await post("login", { email: account.email, password: "temporary" });
  assert.equal(activationRequired.headers.get("set-cookie"), null);
  assert.deepEqual(await activationRequired.json(), { passwordChangeRequired: true });
  assert.equal((await post("setNewPasswordUsingDefaultPassword", {
    email: account.email, defaultPassword: "temporary", newPassword: "new-password",
  })).status, 200);

  const signedIn = await post("login", { email: account.email, password: "new-password" });
  assert.equal(signedIn.status, 200);
  assert.match(signedIn.headers.get("cache-control"), /no-store/);
  assert.deepEqual(await signedIn.json(), { passwordChangeRequired: false });
  const cookie = signedIn.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /Secure/i);
  assert.match(cookie, /SameSite=Lax/i);
  const headers = { Cookie: cookie.split(";")[0] };
  assert.deepEqual(await (await fetch(api + "me", { headers })).json(), account);
  assert.equal(calls.at(-1).authorization, `Bearer ${accessToken}`);

  const signedOut = await post("logout", undefined, headers);
  assert.deepEqual(await signedOut.json(), { serverRevoked: true });
  assert.match(signedOut.headers.get("set-cookie"), /Max-Age=0/i);
  assert.equal(calls.at(-1).authorization, `Bearer ${accessToken}`);
  console.log("Auth smoke test passed.");
} finally {
  next.kill();
  backend.closeAllConnections();
  backend.close();
}
