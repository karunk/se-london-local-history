// Minimal GitHub OAuth proxy for Decap CMS, as a Cloudflare Worker.
// NOT DEPLOYED. See oauth-worker/README.md for setup.
//
// Decap opens  <worker>/auth  in a popup; we send the user to GitHub to
// approve access, GitHub returns to <worker>/callback with a code, we swap it
// for a token and hand the token back to the Decap window with postMessage.
//
// Secrets (set with `wrangler secret put`): GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET
// Variable: ALLOWED_ORIGIN, the site's origin, e.g. https://karun.github.io

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/auth") {
      const state = crypto.randomUUID();
      const gh = new URL("https://github.com/login/oauth/authorize");
      gh.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
      gh.searchParams.set("scope", url.searchParams.get("scope") || "public_repo");
      gh.searchParams.set("state", state);
      return new Response(null, {
        status: 302,
        headers: {
          Location: gh.toString(),
          "Set-Cookie": `decap_oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
        },
      });
    }

    if (url.pathname === "/callback") {
      const cookie = request.headers.get("Cookie") || "";
      const expected = (cookie.match(/decap_oauth_state=([^;]+)/) || [])[1];
      if (!expected || expected !== url.searchParams.get("state")) {
        return page("error", { message: "OAuth state mismatch" }, env.ALLOWED_ORIGIN);
      }
      const res = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code: url.searchParams.get("code"),
        }),
      });
      const data = await res.json();
      if (!data.access_token) {
        return page("error", { message: data.error_description || "No token returned" }, env.ALLOWED_ORIGIN);
      }
      return page("success", { token: data.access_token, provider: "github" }, env.ALLOWED_ORIGIN);
    }

    return new Response("Not found", { status: 404 });
  },
};

// Decap's popup handshake: announce "authorizing:github", wait for the CMS
// window to answer, then send the result only to the allowed origin.
function page(status, content, allowedOrigin) {
  const message = `authorization:github:${status}:${JSON.stringify(content)}`;
  const html = `<!doctype html><html><body><script>
    (function () {
      var allowed = ${JSON.stringify(allowedOrigin)};
      function receive(e) {
        if (e.origin !== allowed) return;
        window.opener.postMessage(${JSON.stringify(message)}, allowed);
        window.removeEventListener("message", receive);
        window.close();
      }
      window.addEventListener("message", receive);
      window.opener.postMessage("authorizing:github", allowed);
    })();
  </script></body></html>`;
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Set-Cookie": "decap_oauth_state=; Path=/; Max-Age=0" },
  });
}
