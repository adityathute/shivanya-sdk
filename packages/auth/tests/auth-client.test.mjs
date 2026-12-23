import assert from "node:assert/strict";
import { test, afterEach } from "node:test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { AuthClient } from "../dist/client/auth-client.js";
import { AuthError } from "../dist/client/types.js";

const packageRoot = fileURLToPath(new URL("../", import.meta.url));
const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  delete globalThis.document;
});

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("build output contains the public JavaScript and stylesheet entrypoints", async () => {
  const packageJson = JSON.parse(await readFile(join(packageRoot, "package.json"), "utf8"));
  assert.equal(packageJson.main, "dist/index.js");
  assert.equal(packageJson.types, "dist/index.d.ts");
  assert.equal(packageJson.exports["./styles"], "./dist/styles/index.css");

  await readFile(join(packageRoot, "dist/index.js"));
  await readFile(join(packageRoot, "dist/index.d.ts"));
  await readFile(join(packageRoot, "dist/styles/index.css"));
});

test("login sends credentials and loads the authenticated user", async () => {
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });

    if (url.endsWith("/auth/csrf/")) {
      return jsonResponse({ data: { csrfToken: "csrf-value" } });
    }

    if (url.endsWith("/auth/login/")) {
      return jsonResponse({
        user: {
          id: "u1",
          email: "user@example.com",
          username: "user",
          email_verified: true,
        },
      });
    }

    return jsonResponse({
      id: "u1",
      email: "user@example.com",
      username: "user",
      email_verified: true,
    });
  };

  const client = new AuthClient({
    baseUrl: "https://api.example.com/",
  });

  const result = await client.login({
    email: "user@example.com",
    password: "secret",
  });

  assert.deepEqual(result, {
    id: "u1",
    email: "user@example.com",
    username: "user",
    email_verified: true,
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "https://api.example.com/api/v1/auth/csrf/");
  assert.equal(calls[0].options.method, "GET");
  assert.equal(calls[0].options.credentials, "include");
  assert.equal(calls[1].url, "https://api.example.com/api/v1/auth/login/");
  assert.equal(calls[1].options.method, "POST");
  assert.equal(calls[1].options.credentials, "include");
  assert.equal(calls[1].options.headers.get("X-CSRFToken"), "csrf-value");
  assert.equal(calls[1].options.headers.get("Content-Type"), "application/json");
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    email: "user@example.com",
    password: "secret",
  });
});

test("unwraps API responses that use a data envelope", async () => {
  globalThis.fetch = async () =>
    jsonResponse({
      data: {
        id: "u1",
        email: "user@example.com",
      },
    });

  const client = new AuthClient({ baseUrl: "https://api.example.com" });
  const user = await client.getCurrentUser();

  assert.deepEqual(user, {
    id: "u1",
    email: "user@example.com",
  });
});

test("adds the configured CSRF header to unsafe requests", async () => {
  globalThis.document = { cookie: "csrftoken=csrf-value" };

  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return jsonResponse({ google_connected: false });
  };

  const client = new AuthClient({ baseUrl: "https://api.example.com" });
  await client.disconnectGoogle();

  assert.equal(request.options.headers.get("X-CSRFToken"), "csrf-value");
});

test("throws AuthError with backend error details", async () => {
  globalThis.fetch = async (url) => {
    if (url.endsWith("/auth/csrf/")) {
      return jsonResponse({ data: { csrfToken: "csrf-value" } });
    }
    return jsonResponse({ detail: "Invalid credentials." }, 401);
  };

  const client = new AuthClient({ baseUrl: "https://api.example.com" });

  await assert.rejects(
    client.login({ email: "user@example.com", password: "wrong" }),
    (error) => {
      assert.ok(error instanceof AuthError);
      assert.equal(error.status, 401);
      assert.equal(error.message, "Invalid credentials.");
      assert.deepEqual(error.data, { detail: "Invalid credentials." });
      return true;
    },
  );
});

test("refreshes once after an authenticated request receives 401", async () => {
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });

    if (url.endsWith("/auth/me/") && calls.filter((call) => call.url.endsWith("/auth/me/")).length === 1) {
      return jsonResponse({ detail: "Expired session." }, 401);
    }

    if (url.endsWith("/auth/csrf/")) {
      return jsonResponse({ data: { csrfToken: "csrf-value" } });
    }

    if (url.endsWith("/auth/refresh/")) {
      return jsonResponse({ success: true });
    }

    return jsonResponse({
      id: "u1",
      email: "user@example.com",
    });
  };

  const client = new AuthClient({ baseUrl: "https://api.example.com" });
  const user = await client.getCurrentUser();

  assert.deepEqual(user, {
    id: "u1",
    email: "user@example.com",
  });
  assert.equal(calls.length, 4);
  assert.equal(calls[0].url, "https://api.example.com/api/v1/auth/me/");
  assert.equal(calls[1].url, "https://api.example.com/api/v1/auth/csrf/");
  assert.equal(calls[2].url, "https://api.example.com/api/v1/auth/refresh/");
  assert.equal(calls[3].url, "https://api.example.com/api/v1/auth/me/");
  assert.equal(calls[2].options.headers.get("X-CSRFToken"), "csrf-value");
});

test("guest probe avoids protected account and refresh calls", async () => {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return jsonResponse({ has_session_credentials: false });
  };
  const client = new AuthClient({
    baseUrl: "https://api.example.com",
    sessionProbePath: "auth/session-availability/",
  });
  assert.equal(await client.getOptionalCurrentUser(), null);
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.endsWith("/auth/session-availability/"));
  assert.equal(calls[0].options.credentials, "include");
  assert.equal(calls[0].options.cache, "no-store");
});

test("cookie presence still requires real account validation and refresh", async () => {
  const calls = [];
  globalThis.document = { cookie: "csrftoken=csrf-value" };
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith("/auth/session-availability/"))
      return jsonResponse({ has_session_credentials: true });
    if (url.endsWith("/auth/refresh/")) return jsonResponse({ success: true });
    if (calls.filter(call => call.url.endsWith("/auth/me/")).length === 1)
      return jsonResponse({ detail: "Expired session." }, 401);
    return jsonResponse({ id: "u1", email: "user@example.com" });
  };
  const client = new AuthClient({
    baseUrl: "https://api.example.com",
    sessionProbePath: "auth/session-availability/",
  });
  assert.equal((await client.getOptionalCurrentUser()).id, "u1");
  assert.deepEqual(calls.map(call => new URL(call.url).pathname), [
    "/api/v1/auth/session-availability/", "/api/v1/auth/me/",
    "/api/v1/auth/refresh/", "/api/v1/auth/me/",
  ]);
  assert.equal(calls[2].options.headers.get("X-CSRFToken"), "csrf-value");
});

test("unavailable or malformed probe preserves legacy account validation", async () => {
  for (const probe of [
    () => jsonResponse({}, 404),
    () => jsonResponse({ has_session_credentials: "false" }),
  ]) {
    const calls = [];
    globalThis.fetch = async (url) => {
      calls.push(url);
      return url.endsWith("/auth/session-availability/")
        ? probe() : jsonResponse({ id: "u1", email: "user@example.com" });
    };
    const client = new AuthClient({
      baseUrl: "https://api.example.com",
      sessionProbePath: "auth/session-availability/",
    });
    assert.equal((await client.getOptionalCurrentUser()).id, "u1");
    assert.equal(calls.length, 2);
    assert.ok(calls[1].endsWith("/auth/me/"));
  }
});

test("strict current-user calls and default clients do not use guest probe", async () => {
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(url);
    return jsonResponse({ id: "u1", email: "user@example.com" });
  };
  const client = new AuthClient({
    baseUrl: "https://api.example.com",
    sessionProbePath: "auth/session-availability/",
  });
  const legacy = new AuthClient({ baseUrl: "https://api.example.com" });
  assert.equal((await client.getCurrentUser()).id, "u1");
  assert.equal((await legacy.getOptionalCurrentUser()).id, "u1");
  assert.ok(calls.every(url => url.endsWith("/auth/me/")));
});

test("does not refresh a failed login request", async () => {
  const calls = [];

  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith("/auth/csrf/")) {
      return jsonResponse({ data: { csrfToken: "csrf-value" } });
    }
    return jsonResponse({ detail: "Invalid credentials." }, 401);
  };

  const client = new AuthClient({ baseUrl: "https://api.example.com" });

  await assert.rejects(client.login({
    email: "user@example.com",
    password: "wrong",
  }), AuthError);

  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "https://api.example.com/api/v1/auth/csrf/");
  assert.equal(calls[1].url, "https://api.example.com/api/v1/auth/login/");
  assert.equal(calls[1].options.headers.get("X-CSRFToken"), "csrf-value");
});

test("token mode uses bearer headers and never bootstraps cookie CSRF", async () => {
  const calls = [];
  let tokens = { accessToken: null, refreshToken: null };

  const tokenStorage = {
    async getAccessToken() { return tokens.accessToken; },
    async getRefreshToken() { return tokens.refreshToken; },
    async setTokens(value) { tokens = value; },
    async clearTokens() { tokens = { accessToken: null, refreshToken: null }; },
  };

  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });

    if (url.endsWith("/auth/login/")) {
      return jsonResponse({
        data: {
          user: { id: "u1", email: "user@example.com" },
          access_token: "access-value",
          refresh_token: "refresh-value",
        },
      });
    }

    return jsonResponse({
      data: { id: "u1", email: "user@example.com" },
    });
  };

  const client = new AuthClient({
    baseUrl: "https://api.example.com",
    mode: "token",
    tokenStorage,
  });

  await client.login({ email: "user@example.com", password: "secret" });
  await client.getCurrentUser();

  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "https://api.example.com/api/v1/auth/login/");
  assert.equal(calls[0].options.credentials, "omit");
  assert.equal(calls[0].options.headers.get("X-Auth-Token-Mode"), "token");
  assert.equal(calls[0].options.headers.has("X-CSRFToken"), false);
  assert.equal(calls[0].options.headers.has("Authorization"), false);
  assert.deepEqual(tokens, {
    accessToken: "access-value",
    refreshToken: "refresh-value",
  });
  assert.equal(calls[1].options.headers.get("Authorization"), "Bearer access-value");
  assert.equal(calls[1].options.headers.get("X-Auth-Token-Mode"), "token");
  assert.equal(calls[1].options.headers.has("X-CSRFToken"), false);
});

test("starts Google password verification with an authenticated token-mode request", async () => {
  let request;
  const tokenStorage = {
    async getAccessToken() { return "access-value"; },
    async getRefreshToken() { return "refresh-value"; },
    async setTokens() {},
    async clearTokens() {},
  };

  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return jsonResponse({
      data: { url: "https://accounts.google.com/o/oauth2/v2/auth?state=verify" },
    });
  };

  const client = new AuthClient({
    baseUrl: "https://api.example.com",
    mode: "token",
    tokenStorage,
  });
  const url = await client.startGooglePasswordVerificationUrl(
    "https://app.example.com/account/security",
  );

  assert.equal(url, "https://accounts.google.com/o/oauth2/v2/auth?state=verify");
  assert.equal(
    request.url,
    "https://api.example.com/api/v1/auth/google/connect/start/?purpose=verify-password&next=https%3A%2F%2Fapp.example.com%2Faccount%2Fsecurity",
  );
  assert.equal(request.options.headers.get("Authorization"), "Bearer access-value");
  assert.equal(request.options.headers.get("X-Auth-Token-Mode"), "token");
});

test("verifies Google and creates a password through the SDK client", async () => {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith("/auth/verify-google-password/")) {
      return jsonResponse({ data: { verification_token: "verified-token" } });
    }
    return jsonResponse({ success: true, message: "Password created successfully." });
  };

  const client = new AuthClient({
  baseUrl: "https://api.example.com",
  mode: "token",
  tokenStorage: {
    async getAccessToken() { return "access-value"; },
    async getRefreshToken() { return "refresh-value"; },
    async setTokens() {},
    async clearTokens() {},
  },
});
  const verification = await client.verifyGooglePassword("google-code");
  await client.createPassword({
    verification_token: verification.verification_token,
    new_password: "StrongPassword123!",
    confirm_password: "StrongPassword123!",
  });

  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "https://api.example.com/api/v1/auth/verify-google-password/");
  assert.deepEqual(JSON.parse(calls[0].options.body), { google_code: "google-code" });
  assert.equal(calls[1].url, "https://api.example.com/api/v1/auth/create-password/");
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    verification_token: "verified-token",
    new_password: "StrongPassword123!",
    confirm_password: "StrongPassword123!",
  });
});

test("starts Google connection with an authenticated token-mode request", async () => {
  let request;
  const tokenStorage = {
    async getAccessToken() { return "access-value"; },
    async getRefreshToken() { return "refresh-value"; },
    async setTokens() {},
    async clearTokens() {},
  };

  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return jsonResponse({
      data: { url: "https://accounts.google.com/o/oauth2/v2/auth?state=signed" },
    });
  };

  const client = new AuthClient({
    baseUrl: "https://api.example.com",
    mode: "token",
    tokenStorage,
  });

  const url = await client.startGoogleConnectUrl("https://app.example.com/account");

  assert.equal(url, "https://accounts.google.com/o/oauth2/v2/auth?state=signed");
  assert.equal(
    request.url,
    "https://api.example.com/api/v1/auth/google/connect/start/?next=https%3A%2F%2Fapp.example.com%2Faccount",
  );
  assert.equal(request.options.headers.get("Authorization"), "Bearer access-value");
  assert.equal(request.options.headers.get("X-Auth-Token-Mode"), "token");
});

test("builds the Google start URL with the optional next location", () => {
  const client = new AuthClient({
    baseUrl: "https://api.example.com/",
    apiPrefix: "/api/v2/",
  });

  assert.equal(
    client.googleStartUrl("https://app.example.com/account"),
    "https://api.example.com/api/v2/auth/google/start/?next=https%3A%2F%2Fapp.example.com%2Faccount&mode=cookie",
  );
});

test("email and Google registration read the current language without changing existing logins", async () => {
  const bodies = [];
  globalThis.fetch = async (_url, init) => {
    bodies.push(JSON.parse(init.body));
    return jsonResponse({ data: { id: "1" } });
  };
  let language = "mr";
  const client = new AuthClient({
    baseUrl: "https://example.test", mode: "token",
    getRegistrationLanguage: () => language,
  });
  await client.register({ email: "a@example.test" });
  assert.equal(bodies[0].language, "mr");
  language = "hi";
  assert.equal(new URL(client.googleStartUrl()).searchParams.get("language"), "hi");
  await client.register({ language: "en" });
  assert.equal(bodies[1].language, "en");
  language = "invalid";
  assert.equal(new URL(client.googleStartUrl()).searchParams.has("language"), false);
  await client.register({});
  assert.equal("language" in bodies[2], false);
});
