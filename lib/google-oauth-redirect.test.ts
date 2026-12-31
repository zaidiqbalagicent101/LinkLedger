import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { getGoogleRedirectUri } from "./google-oauth-redirect";

const env = process.env as Record<string, string | undefined>;
const originalNodeEnv = env.NODE_ENV;
const originalAppBaseUrl = env.APP_BASE_URL;
const originalGoogleRedirectUri = env.GOOGLE_REDIRECT_URI;

afterEach(() => {
  if (originalNodeEnv === undefined) delete env.NODE_ENV;
  else env.NODE_ENV = originalNodeEnv;
  if (originalAppBaseUrl === undefined) delete env.APP_BASE_URL;
  else env.APP_BASE_URL = originalAppBaseUrl;
  if (originalGoogleRedirectUri === undefined) delete env.GOOGLE_REDIRECT_URI;
  else env.GOOGLE_REDIRECT_URI = originalGoogleRedirectUri;
});

describe("Google OAuth redirect URI", () => {
  it("uses the request origin in development, ignoring a stale redirect override", () => {
    env.NODE_ENV = "development";
    env.GOOGLE_REDIRECT_URI = "https://old.example/api/integrations/google/callback";

    assert.equal(
      getGoogleRedirectUri(new URL("http://localhost:3000/api/integrations/google/signin")),
      "http://localhost:3000/api/integrations/google/callback",
    );
  });

  it("uses the configured tunnel origin only for a matching forwarded host", () => {
    env.NODE_ENV = "development";
    env.APP_BASE_URL = "https://tunnel.example";
    const tunnelHeaders = new Headers({ "x-forwarded-host": "tunnel.example" });
    const unrelatedHeaders = new Headers({ "x-forwarded-host": "other.example" });

    assert.equal(
      getGoogleRedirectUri(new URL("https://localhost:3000/api/integrations/google/signin"), tunnelHeaders),
      "https://tunnel.example/api/integrations/google/callback",
    );
    assert.equal(
      getGoogleRedirectUri(new URL("http://localhost:3000/api/integrations/google/signin"), unrelatedHeaders),
      "http://localhost:3000/api/integrations/google/callback",
    );
  });

  it("uses the configured canonical HTTPS origin in production", () => {
    env.NODE_ENV = "production";
    env.APP_BASE_URL = "https://ledger.example";

    assert.equal(
      getGoogleRedirectUri(new URL("https://preview.example/api/integrations/google/signin")),
      "https://ledger.example/api/integrations/google/callback",
    );
  });

  it("requires a canonical base URL in production", () => {
    env.NODE_ENV = "production";
    delete env.APP_BASE_URL;

    assert.throws(
      () => getGoogleRedirectUri(new URL("https://preview.example")),
      /APP_BASE_URL must be configured/,
    );
  });

  it("rejects non-HTTPS production origins", () => {
    env.NODE_ENV = "production";
    env.APP_BASE_URL = "http://ledger.example";

    assert.throws(
      () => getGoogleRedirectUri(new URL("https://preview.example")),
      /APP_BASE_URL must be an HTTPS origin/,
    );
  });
});
