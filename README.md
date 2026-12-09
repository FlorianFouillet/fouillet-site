# fouillet-site

The source of [florianfouillet.com](https://florianfouillet.com), Florian Fouillet's personal site: three pages of HTML and CSS with self-hosted fonts.

- **The text** lives in `content/`, in Markdown, one file per section; `content/README.md` says which file is which and what Markdown it takes.
- **The markup** around it lives in `templates/` (page shell, heads, footers, the map figure); `build.mjs` turns both into the site, in `dist/`, and copies the static files (`style.css`, `theme.js`, fonts, images, `_headers`, `robots.txt`) next to them. Only `dist/` is served. The build fails, naming the file and line, on raw HTML, a missing or unexpected file, a missing field, or an inside link that points nowhere; it sets links to other sites to open in a new tab.
- **Two scripts** run on the site: its own `theme.js`, the light/dark switch (it keeps the visitor's choice in `localStorage`, on their device only), and Cloudflare Web Analytics' beacon, which counts visits without cookies (its token is public, in the page). No other outside request.
- **Hosting:** a Cloudflare Worker with static assets (`wrangler.jsonc`), built and deployed by Cloudflare on every push: installing the dependencies runs the build (`prepare` in `package.json`), then `npx wrangler deploy` on `main`, or `npx wrangler preview` on any other branch, which gets a preview of its own. The build is in the repo on purpose: Cloudflare's branch builds skip the dashboard's build command. The headers in `_headers` carry a content-security policy that allows the site's own scripts and that beacon, and nothing else.

## Build and preview

```sh
npm ci          # installs, and builds dist/
npm run build   # builds again after an edit
cd dist && python3 -m http.server
```

Then open <http://localhost:8000>. The headers in `_headers` apply on Cloudflare only.

## Licence

No licence is given for the text. The fonts, Newsreader and Didact Gothic, keep their own licence, the SIL Open Font License 1.1 (in `fonts/`).
