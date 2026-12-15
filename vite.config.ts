import { reactRouter } from "@react-router/dev/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { nativeBuiltins } from "@dustinedwards/devkit/vite/native-builtins";
import { siteScript } from "@dustinedwards/devkit/vite/site-script";
import { defineConfig, type Plugin } from "vite";
import { PAGES, shareCardPath } from "./app/config/pages.ts";
import { pageCard } from "./scripts/share-cards.ts";

// public/_headers is written before the build by site-runtime-headers from the registry entry (npm run headers).

/** Each page's share card but the home page's (scripts/share-cards.ts), written into the client build at /og/<path>.png. */
function shareCards(): Plugin {
  return {
    name: "bsw-share-cards",
    apply: "build",
    async generateBundle() {
      if (this.environment.name !== "client") return;
      for (const page of PAGES.filter((p) => p.path !== "/")) {
        this.emitFile({
          type: "asset",
          fileName: shareCardPath(page.path).slice(1),
          source: await pageCard(page),
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [
    nativeBuiltins(),
    siteScript(),
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    reactRouter(),
    shareCards(),
  ],
  // The Worker bundle; Vite leaves SSR output unminified by default. Its source maps go up with each deploy, so stack
  // traces in Workers Logs stay readable.
  environments: { ssr: { build: { minify: true, sourcemap: true } } },
  resolve: {
    tsconfigPaths: true,
  },
});
