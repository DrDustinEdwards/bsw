// Loads the app's TypeScript the way Vite resolves it: extensionless relative imports and the ~/ alias, for node --test.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

export const app = new URL("../app/", import.meta.url).href;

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
