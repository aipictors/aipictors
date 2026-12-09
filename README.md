<div align="center">
  <a href="https://www.aipictors.com">
    <img height="96" alt="Aipictors" src="public/icon.svg">
  </a>

  <h1>Aipictors Web</h1>

  <img width="150" alt="Pictor-chan" src="public/images/pictor-chan/gacha-loading.webp">

  <p><b>"Welcome to Aipictors development!"</b> — Pictor-chan</p>

  <p>
    <a href="https://github.com/aipictors/aipictors/actions/workflows/deploy.yml"><img alt="Deploy" src="https://github.com/aipictors/aipictors/actions/workflows/deploy.yml/badge.svg"></a>
    <a href="https://github.com/aipictors/aipictors/actions/workflows/test.yml"><img alt="Test" src="https://github.com/aipictors/aipictors/actions/workflows/test.yml/badge.svg"></a>
  </p>

  <p>
    <a href="https://remix.run/">Remix 2 (Vite)</a> ·
    <a href="https://workers.cloudflare.com/">Cloudflare Workers</a> ·
    <a href="https://gql-tada.0no.co/">GraphQL (gql.tada + Apollo)</a> ·
    <a href="https://tailwindcss.com/">Tailwind CSS 4</a> ·
    <a href="https://ui.shadcn.com/">shadcn/ui</a> ·
    <a href="https://lingui.dev/">Lingui</a> ·
    <a href="https://bun.sh/">bun</a>
  </p>

  <p>The front end of <a href="https://www.aipictors.com">www.aipictors.com</a> — an AI illustration community where you can browse, generate and post AI art.</p>
</div>

---

## 📖 Aipictors in four panels

Pictor-chan, our mascot, explains what the site does. (The panels and captions come from the in-app [user guide](https://www.aipictors.com/en/help), which is translated into 16 languages.)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="public/images/help-manga/start-1.webp" alt="Pictor-chan says hello">
      <br><sub><b>1.</b> Aipictors: post, generate and support AI art<br><i>"Hi there! I'm Pictor-chan!"</i></sub>
    </td>
    <td width="50%" align="center">
      <img src="public/images/help-manga/start-2.webp" alt="Browsing works">
      <br><sub><b>2.</b> Browse works without signing in<br><i>"Find favorites among hundreds of thousands of works"</i></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="public/images/help-manga/gen-2.webp" alt="Choosing a model">
      <br><sub><b>3.</b> Pick a model and LoRA, then hit Generate<br><i>"The model changes the style!"</i></sub>
    </td>
    <td width="50%" align="center">
      <img src="public/images/help-manga/post-4.webp" alt="Posting a work">
      <br><sub><b>4.</b> Done! It shows up in new works and tag pages<br><i>"Hope lots of people see it!"</i></sub>
    </td>
  </tr>
</table>

## 🚀 Run it in three minutes

<img align="right" width="110" alt="" src="public/images/pictor-chan/run.webp">

```bash
curl -fsSL https://bun.sh/install | bash   # bun 1.2+ (Windows: winget install Oven-sh.Bun)
bun i                                       # install dependencies
bun run dev                                 # http://localhost:3000
```

> [!TIP]
> No backend setup is needed. Without `../aipictors-system/.env` the dev server talks to the production GraphQL API (`https://api.aipictors.com/`) as a logged-out visitor. If that file exists, `bun run dev` loads it automatically.

<br clear="right">

## 🧰 Everyday commands

| What you want | Command | Takes about |
| --- | --- | --- |
| Dev server | `bun run dev` | — |
| Unit tests (happy-dom) | `bun test` | 10 s (2,000+ tests) |
| Type check (changed files only) | `bun run check` | a few seconds (first run ≈ 1.5 min) |
| Type check from scratch | `bun run check:full` | 1.5 min |
| Everything CI checks | `bun run verify` | lint (oxlint) → i18n → tests → types |
| Production build | `bun run build` | 40 s |
| Refresh the GraphQL schema | `bun run gql:generate` | commit both `schema.graphql` and `app/graphql-env.d.ts` |
| Extract UI strings | `bun run i18n:extract` | then fill in `app/locales/en/messages.po` |
| Format | `bun run format` | Biome |

## 🗺️ How it fits together

```mermaid
flowchart LR
  user(["Browser / mobile app"]) --> front["<b>aipictors</b> (this repo)<br/>Cloudflare Worker<br/>Remix SSR + static assets"]
  front -. HTML cache .-> kv[("KV<br/>PAGE_CACHE")]
  front -- service binding --> system["<b>aipictors-system</b><br/>GraphQL · api.aipictors.com"]
  front -- service binding --> api["<b>aipictors-api</b><br/>REST · coins, Stripe,<br/>generation queue"]
  front -- service binding --> resize["<b>image-resize</b><br/>/_w/&lt;width&gt;/&lt;key&gt;"]
  front --> search[("D1<br/>aipictors-search")]
  system --> d1core[("D1<br/>core · content · activity")]
  api --> d1gen[("D1<br/>gen · genlog")]
  resize --> r2[("R2<br/>files · image-variants")]
  api --> gpu["RunPod GPUs<br/>ComfyUI"]
  gpu --> r2gen[("R2<br/>generative-files")]
```

- **Pages are rendered on the edge.** `worker-entry.ts` → `functions/[[path]].ts` serves static files, inlines critical CSS, and shares list-page HTML across locations through KV (`app/lib/edge-page-cache.ts`).
- **Backends are reached through service bindings**, not public URLs, while rendering. In the browser, Apollo batches logged-in queries; logged-out queries go one by one because the API caches each of them.
- **Images** are resized on the same domain (`/_w/…`) by the image-resize Worker and cached in R2.
- **Generation** requests go to aipictors-api, which queues them for ComfyUI on RunPod. Results land in R2.

### Where things live

| Path | What's inside |
| --- | --- |
| `app/routes/` | Pages. Only `<name>/route.tsx` becomes a route (`flatRoutes()`). `($lang)` is an optional locale prefix such as `/en`. Page-only code sits next to it in `components/`, `hooks/`, `utils/` |
| `app/components/` | Shared components. `ui/` is generated by shadcn/ui — leave it alone |
| `app/lib/` `app/utils/` `app/hooks/` | Shared logic. Server-only code is `*.server.ts` |
| `app/locales/` | Lingui catalogs for 16 languages. Japanese is the source; new strings are machine-translated by CI |
| `app/graphql-env.d.ts` | Generated from `schema.graphql` — never edit by hand |
| `functions/[[path]].ts` | Request entry: caching, critical CSS, API bindings |
| `worker-entry.ts` | The Worker itself (cache purge, hourly IndexNow submission) |
| `public/` | Files served as-is (Pictor-chan lives in `public/images/pictor-chan/` and `public/images/help-manga/`) |
| `docs/` | Design notes and specs ([index](docs/README.md), in Japanese) |

## 🚢 Deploy: push to `main` = production

<img align="right" width="110" alt="" src="public/images/pictor-chan/gacha-wow.webp">

A push to `main` makes [`deploy.yml`](.github/workflows/deploy.yml) ship to https://www.aipictors.com in **about a minute**:

1. Install dependencies.
2. Run the **build** and **lint + unit tests** in parallel — failing tests stop the deploy.
3. `wrangler deploy`.

[`test.yml`](.github/workflows/test.yml) type-checks in parallel and does **not** block the deploy, so run `bun run verify` (or at least `bun run check`) before you push. Changes to `*.md` and `docs/` alone don't deploy. Details and rollback: [docs/deploy.md](docs/deploy.md).

<br clear="right">

## 🤝 Contributing

- Workflow and code style: [CONTRIBUTING.md](CONTRIBUTING.md)
- For AI coding agents: [AGENTS.md](AGENTS.md) (shared) / [CLAUDE.md](CLAUDE.md) (Claude Code)
- Tests: [docs/testing.md](docs/testing.md) · Performance: [docs/performance.md](docs/performance.md) · i18n: [docs/i18n.md](docs/i18n.md)

A few house rules worth knowing up front:

- Write UI text in Japanese with Lingui (`` t`…` `` from `useLingui()`); never hard-code `"ja" | "en"` — use `~/lib/i18n/locales`.
- Use `graphql()` from gql.tada and let the schema type the result; no hand-written `useQuery<…>` generics or `as` casts.
- No `any`, `as any` or `@ts-ignore` to hide type errors.

## 🐱 Meet Pictor-chan

<table>
  <tr>
    <td width="50%" align="center">
      <img src="public/images/help-manga/pic-1.webp" alt="Pictor-chan">
      <br><sub><b>1.</b> Aipictors' official mascot<br><i>"Nice to meet you again!"</i></sub>
    </td>
    <td width="50%" align="center">
      <img src="public/images/help-manga/pic-2.webp" alt="Lobby chat">
      <br><sub><b>2.</b> Chat with everyone in the lobby<br><i>"Let's chat~"</i></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="public/images/help-manga/pic-3.webp" alt="Pictor-chan Run">
      <br><sub><b>3.</b> Play the free 3D game “Pictor-chan Run”<br><i>"How far can I go?"</i></sub>
    </td>
    <td width="50%" align="center">
      <img src="public/images/help-manga/pic-4.webp" alt="Discord">
      <br><sub><b>4.</b> I answer questions on Discord, too<br><i>"Ask me anytime!"</i></sub>
    </td>
  </tr>
</table>

## 📣 Bugs and feedback

<img align="left" width="80" alt="" src="public/images/pictor-chan/oops.webp">

Report bugs through [Issues](https://github.com/aipictors/aipictors/issues/new/choose) (a GitHub account is required).
Ideas and requests are welcome on [Discord](https://discord.gg/7jA2MmtvtR).

<br clear="left">

---

<div align="center">
  <img width="90" alt="" src="public/images/pictor-chan/gacha-nice.webp">
  <p><sub>Made with 💙🧡 by Aipictors — say hi to Pictor-chan <a href="https://www.aipictors.com/pictor-chan">here</a></sub></p>
</div>
