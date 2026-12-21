# GitHub login for the hosted editor

Not set up yet. Do this only when the site is on GitHub Pages.

The editor at `/admin` needs a GitHub login to save changes, and GitHub Pages can't run the small server step that login needs. This folder is a Cloudflare Worker (free plan) that does that step. The site itself stays on GitHub Pages.

1. **GitHub OAuth app.** GitHub → Settings → Developer settings → OAuth Apps → New. Homepage URL: your site. Callback URL: `https://<worker-name>.<your-subdomain>.workers.dev/callback`. Note the Client ID and create a Client secret.
2. **Deploy the worker** (needs a Cloudflare account):
   ```bash
   cd oauth-worker
   npx wrangler login
   npx wrangler secret put GITHUB_CLIENT_ID
   npx wrangler secret put GITHUB_CLIENT_SECRET
   npx wrangler deploy
   ```
   Set `ALLOWED_ORIGIN` in `wrangler.toml` to your site's origin first, e.g. `https://karun.github.io`.
3. **Point Decap at it.** In `admin/config.yml`, set `repo:` to your repo and uncomment `base_url:` with the worker URL. Change `site_url` and `display_url` to the public site.

Only people with write access to the repo can save. Each save is a commit to `main`, which redeploys the site.
