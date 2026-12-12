# USCS static site — working notes for Claude

Static website for USCS Behavioral Health / Union Counseling (uscs.info), a mental health practice in Malta and Niskayuna, NY. Hosted on GitHub Pages; every push to `main` builds and deploys via `.github/workflows/deploy.yml`.

## How it's built
- `node build.js` → `dist/`. Zero dependencies; don't add npm packages without asking.
- Pages: `src/pages/<slug>.html` → `/<slug>/`. `index.html` is the homepage, `404.html` the not-found page.
- Each page starts with a `---` header: `title:` (required), `description:` (meta description), optional `noindex: true`, `frames:` / `forms:` (extra CSP sources for embeds and form actions on that page only).
- Shared data (offices, phones, fax, map links, menus, footer links): `src/data/site.json`. Change office details only there.
- Layout, header, footer, components and shortcodes (`[[locations]]`, `[[offices]]`, `[[phones]]`, `[[cta]]`): functions in `build.js`.
- Styles: `src/assets/css/site-styles.css` (original look), `enhancements.css` (header/footer/motion). `bootstrap.css` / `bootstrap.bundle.js` are compiled Bootstrap 5.2 — don't edit.
- PDFs and downloads go in `src/assets/files/`, images in `src/assets/img/`. Link with root paths (`/assets/files/x.pdf`); the build adds the GitHub Pages base path when needed.

## Rules
- This is a healthcare site. Never put patient information in the repo, and never add a form that collects health information unless it posts to a HIPAA-compliant service the practice has a BAA with.
- Each page has a strict Content-Security-Policy meta tag: no inline scripts or `style=""` attributes. Use classes, or `data-delay` for reveal timing.
- Keep the 988 crisis line in the footer.
- Keep URLs identical to the old WordPress site (`/about-union-counseling/` etc.) so links and search results keep working.
- Check every change with `node build.js` (and a browser preview when layout changes) before committing.
