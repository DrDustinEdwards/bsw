// A Carrel delete of an upload the page's code still names is refused: the adapter reports every uploads/ key in app/data/content.ts as in use.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

const app = new URL("../app/", import.meta.url).href;
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("~/")) {
      const base = new URL(specifier.slice(2), app);
      for (const target of [base, new URL(`${base.href}.ts`), new URL(`${base.href}.tsx`)])
        if (existsSync(target) && /\.[cm]?[jt]sx?$/.test(target.pathname))
          return next(target.href, context);
    }
    if (
      specifier.startsWith(".") &&
      context.parentURL?.startsWith(app) &&
      !/\.[cm]?[jt]sx?$/.test(specifier)
    ) {
      const target = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(target)) return next(target.href, context);
    }
    return next(specifier, context);
  },
});
const { codeUploadUses } = await import(new URL("lib/carrel/media-adapter.server.ts", app).href);
const { FLAGSHIP, TEAM } = await import(new URL("data/content.ts", app).href);

test("every upload the homepage names is reported as in use", () => {
  const uses = codeUploadUses();
  const named = [FLAGSHIP.photo.src, ...TEAM.map((m: { photo: { src: string } }) => m.photo.src)]
    .filter((src: string) => src.startsWith("/uploads/"))
    .map((src: string) => src.slice(1));
  assert.ok(named.length >= 6, "the flagship and five team photos");
  for (const key of named) assert.ok((uses.get(key) ?? []).length > 0, key);
  assert.equal(uses.has("uploads/2026/11/unused-00000000.webp"), false);
});
