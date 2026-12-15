/// <reference types="node" />
// The Worker's configuration (cf 1, @cloudflare/vite-plugin 2). The D1 database's id stays out of git (public repo): CI's
// deploy sets BSW_D1_DATABASE_ID from the repository variable D1_DATABASE_ID, and the placeholder stands in for a local
// build and the tests. Secrets are set with `cf workers secrets`, never here: CARREL_SITE_KEY (Carrel's key for this site),
// ANTHROPIC_API_KEY (the media suggestions, straight at Anthropic) and, optionally, OPERATOR_TOKEN (the bearer Capsid Admin
// calls /api/operator with).
import { bindings, defineConfig, exports, triggers } from "cf/config";

const ZERO_D1 = "00000000-0000-4000-8000-000000000000";

export default defineConfig({
  worker: {
    name: "bsw",
    // No newer than the workerd that @cloudflare/vite-plugin bundles supports, or `npm run dev` refuses to start.
    compatibilityDate: "2026-10-19",
    compatibilityFlags: ["nodejs_compat", "enable_request_signal"],
    entrypoint: "./workers/app.ts",
    // bsw is a mockup served only on its workers.dev address (https://bsw.dustin-edwards.workers.dev), with no custom
    // domain, so both stay on as they are today.
    workersDev: true,
    previewUrls: true,
    observability: {
      enabled: true,
      logs: {
        enabled: true,
        headSamplingRate: 1,
      },
      traces: {
        enabled: true,
        headSamplingRate: 0.1,
      },
    },
    // Edge page cache (site-runtime ./edge-cache, workers/app.ts): the default export is the gateway and is never
    // stored; it calls the Renderer with the path and query as the cache key, and the Renderer's responses are stored.
    // Only a page routes/layout.tsx marks shared is kept; the rest are sent no-store. The page's copy is code, so a
    // deploy is the only thing that changes a page: no `cross_version_cache`, so every deploy starts cold.
    cache: {
      enabled: true,
    },
    // 03:47 UTC nightly: the D1 dump and the media files backup. Every minute: site-api's maintenance (failed hooks, the
    // trash) and unfinished writes (workers/app.ts scheduled).
    triggers: [
      triggers.scheduled({
        schedule: "47 3 * * *",
      }),
      triggers.scheduled({
        schedule: "* * * * *",
      }),
    ],
    env: {
      // The deployed commit for /health's `sha`: the deploy job's build reads GITHUB_SHA. Empty for a local build.
      DEPLOY_SHA: bindings.text(process.env.GITHUB_SHA ?? ""),
      // The deployed version's time: /health's cron check holds a job's "never ran" warning until its first window since
      // the deploy has passed.
      CF_VERSION_METADATA: bindings.versionMetadata(),
      // Static assets, so /media can read the site's own photographs (app/lib/media/images.ts) through a binding. The Vite
      // plugin supplies the directory from the client build output.
      ASSETS: bindings.assets(),
      // The media library's index (drizzle/), site-api's store and the cron runs /health reads.
      DB: bindings.d1({
        name: "bsw",
        id: process.env.BSW_D1_DATABASE_ID || ZERO_D1,
      }),
      // BACKUPS: nightly D1 dumps, and copies of the media files under files/media/ (d1-dump, app/lib/backup.server.ts).
      // MEDIA: the media library Carrel uploads to (app/lib/media), each file under uploads/ and served at /media/<key>, with
      // the earlier bytes of a replaced or turned file under history/, which is never served. Both buckets must exist before
      // the deploy that names them.
      BACKUPS: bindings.r2({
        name: "bsw-backups",
      }),
      MEDIA: bindings.r2({
        name: "bsw-media",
      }),
      // Cloudflare Images: each picture's sizes (site-runtime ./image, /media/<key>?w=), and the turns, mirrors and shrinks
      // an editor asks for in Carrel. Carries no id.
      IMAGES: bindings.images({}),
      // The CSP report sink (workers/app.ts), per address. namespace must be this site's own: sites sharing one share
      // counters.
      CSP_REPORT_RATE_LIMIT: bindings.rateLimit({
        namespace: "7601",
        simple: {
          limit: 60,
          period: 60,
        },
      }),
      // Per-key rate limits for the operator API (/api/operator, site-runtime ./operator) and Carrel's site API:
      // site-runtime's RateLimiter, exported from workers/app.ts, one SQLite-backed instance per key.
      RATE_LIMITER: bindings.durableObject({
        worker: "bsw",
        exportName: "RateLimiter",
      }),
    },
    // The class already lives as a SQLite Durable Object (the old `migrations` v1, now retired: moving to `exports` needs no
    // data migration). Gradual deploys are not offered for a Worker with these, and bsw deploys at once anyway.
    exports: {
      RateLimiter: exports.durableObject({
        storage: "sqlite",
      }),
      default: exports.worker({
        cache: {
          enabled: false,
        },
      }),
      Renderer: exports.worker({
        cache: {
          enabled: true,
        },
      }),
    },
  },
});
