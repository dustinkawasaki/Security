(function (global) {
  "use strict";

  const methods = Object.freeze({
    "/auth/v1/signup": ["POST"],
    "/auth/v1/token": ["POST"],
    "/auth/v1/logout": ["POST"],
    "/auth/v1/user": ["GET"],
    "/rest/v1/security_devices": ["GET"],
    "/rest/v1/rpc/security_register_device": ["POST"],
    "/rest/v1/rpc/security_approve_device": ["POST"],
    "/rest/v1/rpc/security_revoke_device": ["POST"],
    "/rest/v1/vexora_ai_memory": ["GET", "POST", "DELETE"],
  });

  function isAllowedRequest(path, method, baseUrl) {
    try {
      const base = new URL(baseUrl);
      const target = new URL(path, base);
      const verb = String(method || "GET").toUpperCase();
      if (target.origin !== base.origin || !Object.hasOwn(methods, target.pathname)) return false;
      if (!methods[target.pathname].includes(verb)) return false;

      if (target.pathname === "/auth/v1/token") {
        return target.searchParams.size === 1 &&
          ["password", "refresh_token"].includes(target.searchParams.get("grant_type"));
      }
      if (target.pathname === "/rest/v1/vexora_ai_memory") {
        if (verb === "GET") return target.searchParams.size === 3 &&
          target.searchParams.get("select") === "id,memory_type,content,source,review_status,created_at" &&
          target.searchParams.get("order") === "created_at.desc" &&
          target.searchParams.get("limit") === "100";
        if (verb === "POST") return target.searchParams.size === 0;
        if (verb === "DELETE") return target.searchParams.size === 1 &&
          /^eq\.[0-9a-f-]{36}$/i.test(target.searchParams.get("id") || "");
        return false;
      }
      if (target.pathname === "/rest/v1/security_devices") {
        return target.searchParams.size === 2 &&
          target.searchParams.get("select") === "id,label,fingerprint,status,created_at,last_seen_at,revoked_at" &&
          target.searchParams.get("order") === "created_at.desc";
      }
      return target.searchParams.size === 0;
    } catch {
      return false;
    }
  }

  global.VexoraSecurityNetworkPolicy = Object.freeze({ isAllowedRequest });
})(globalThis);
