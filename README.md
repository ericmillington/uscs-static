# uscs.info

Website for USCS Behavioral Health / Union Counseling. Plain static HTML, built by a small script and published on GitHub Pages.

## Editing

The easiest way is to ask Claude ("add a provider to Meet Our Providers", "change the Malta fax number"). To edit by hand:

| To change | Edit |
|---|---|
| A page's text | `src/pages/<page>.html` |
| Office address, phone, fax, map link | `src/data/site.json` (updates every page) |
| Menu or footer links | `src/data/site.json` |
| A PDF form | replace the file in `src/assets/files/` |
| Look and layout | `src/assets/css/*.css`, `build.js` |

Push to `main` and GitHub rebuilds the site in about a minute (see the **Actions** tab).

## Preview locally

```
node build.js
npx serve dist
```

## Going live on uscs.info

1. In the repo: **Settings → Pages → Source: GitHub Actions**.
2. At your DNS provider: `www` CNAME → `<github-username>.github.io`, and the bare `uscs.info` A records → GitHub Pages IPs (185.199.108.153, .109.153, .110.153, .111.153).
3. Back in **Settings → Pages**, enter `www.uscs.info` and tick **Enforce HTTPS** once the certificate is ready.
