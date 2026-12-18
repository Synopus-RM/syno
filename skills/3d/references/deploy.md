# Deploy

Every deploy, push, DNS change or upload needs its own yes from the owner.

| Host | When | Notes |
|---|---|---|
| Vercel | The default for Next.js | Use the Vercel MCP or `vercel deploy`. Put keys in Project > Environment Variables (server-only). Large files over ~4 MB load faster from a CDN bucket |
| Cloudflare Pages + R2 | Large models or video, global audience | Deploy the site with OpenNext for Cloudflare or as a static export. Put big GLB, HDRI and video files in R2 behind a custom domain with long cache headers, and point `scene.config.ts` at them |
| Hostinger | The client already hosts there | Node.js hosting runs `next start`. Shared hosting needs a static export (`output: "export"`) |
| Static export | Handing over a folder | `output: "export"` in `next.config.mjs`. **Server routes (voice, paid APIs) don't run in a static export**, so a talking avatar or live TTS needs one of the hosts above |

## Before deploying

1. The gates pass: `node gates.mjs <root> --record`.
2. Gate 4 passed: the owner saw the QC results and said go.
3. Keys are set in the host's settings, not in files.
4. The `.glb`, `.hdr`, `.ktx2` and `.webp` files are served with `Cache-Control: public, max-age=31536000, immutable` (the starter's `next.config.mjs` does this for `/3d/*`).
