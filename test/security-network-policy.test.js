const test = require("node:test");
const assert = require("node:assert/strict");
require("../security-network-policy.js");

const policy = globalThis.VexoraSecurityNetworkPolicy;
const base = "https://chrnvowlgjqfwnbzycir.supabase.co";

test("allows only the approved device registry read", () => {
  assert.equal(policy.isAllowedRequest(
    "/rest/v1/security_devices?select=id,label,fingerprint,status,created_at,last_seen_at,revoked_at&order=created_at.desc",
    "GET",
    base,
  ), true);
});

test("blocks requests to the VEXORA Bot Worker", () => {
  assert.equal(policy.isAllowedRequest(
    "https://vexora-discord.dustinleon11.workers.dev/api/security/event",
    "POST",
    base,
  ), false);
});

test("blocks unapproved Supabase tables and RPC functions", () => {
  assert.equal(policy.isAllowedRequest("/rest/v1/vexora_guild_settings", "GET", base), false);
  assert.equal(policy.isAllowedRequest("/rest/v1/rpc/arbitrary_function", "POST", base), false);
});

test("blocks methods not explicitly allowed for a route", () => {
  assert.equal(policy.isAllowedRequest("/rest/v1/security_devices", "DELETE", base), false);
});

test("only allows password and refresh-token grant types", () => {
  assert.equal(policy.isAllowedRequest("/auth/v1/token?grant_type=password", "POST", base), true);
  assert.equal(policy.isAllowedRequest("/auth/v1/token?grant_type=refresh_token", "POST", base), true);
  assert.equal(policy.isAllowedRequest("/auth/v1/token?grant_type=client_credentials", "POST", base), false);
});

test("rejects unexpected query parameters and external origins", () => {
  assert.equal(policy.isAllowedRequest("/auth/v1/user?select=*", "GET", base), false);
  assert.equal(policy.isAllowedRequest("https://evil.example/steal", "GET", base), false);
});
