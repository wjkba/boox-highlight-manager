import type { Auth } from "./types";
import { isAllowed } from "./types";

/** No sign-in: everyone who can reach the server is the same single user. */
export function createNoAuth(): Auth {
  const user = { id: "local", name: null, email: null };
  return { authenticate: () => user };
}

/**
 * Trusts a user header set by a reverse proxy (Authelia, Authentik, oauth2-proxy,
 * Tailscale Serve...). Only safe when the proxy is the sole way to reach the server.
 */
export function createHeaderAuth(options: {
  userHeader: string;
  emailHeader: string | null;
  nameHeader: string | null;
  allowedUsers: string[];
}): Auth {
  return {
    authenticate(c) {
      const login = c.req.header(options.userHeader)?.trim();
      if (!login) return null;
      const email = options.emailHeader ? c.req.header(options.emailHeader)?.trim() || null : null;
      const name = options.nameHeader ? c.req.header(options.nameHeader)?.trim() || null : null;
      if (!isAllowed(options.allowedUsers, [login, email])) return null;
      return { id: `header:${login.toLowerCase()}`, name: name ?? login, email };
    },
  };
}
