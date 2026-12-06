// A Carrel delete of an upload the page's code still names is refused before it touches R2: the adapter reports every uploads/ key in app/data/content.ts as in use.
import { test } from "node:test";
import assert from "node:assert/strict";
import { app } from "./register-app.ts";

const { carrelMediaAdapter } = await import(
  new URL("lib/carrel/media-adapter.server.ts", app).href
);
const { FLAGSHIP, TEAM } = await import(new URL("data/content.ts", app).href);

const row = (key: string) => ({
  key,
  rev: 1,
  filename: null,
  content_type: "image/webp",
  bytes: 1,
  width: 1,
  height: 1,
  sha256: "0".repeat(64),
  alt: "",
  caption: null,
  tags: "[]",
  focus: null,
  credit: null,
  license: null,
  source_url: null,
  license_expires: null,
  taken_at: null,
  uploaded_at: "2026-11-01T00:00:00.000Z",
  trashed_at: null,
  placeholder: null,
  color: null,
});

function adapter() {
  const touched: string[] = [];
  const db = {
    prepare: () => ({
      bind: (...args: unknown[]) => ({
        first: async () => row(String(args[0])),
        all: async () => ({ results: [] }),
        run: async () => ({ meta: {} }),
      }),
    }),
  };
  const bucket = {
    get: async () => null,
    delete: async (key: string) => void touched.push(key),
    put: async (key: string) => void touched.push(key),
  };
  return {
    touched,
    adapter: carrelMediaAdapter({ DB: db, MEDIA: bucket, IMAGES: {} }),
  };
}

test("deleting an upload the homepage names is refused and touches no storage", async () => {
  const named = [FLAGSHIP.photo.src, ...TEAM.map((m: { photo: { src: string } }) => m.photo.src)]
    .filter((src: string) => src.startsWith("/uploads/"))
    .map((src: string) => src.slice(1));
  assert.ok(named.length >= 6, "the flagship and five team photos");
  for (const key of named) {
    const { adapter: media, touched } = adapter();
    await assert.rejects(
      media.delete(key, { expectedVersion: "1", changeId: "c" }),
      (error: Error) => error.name === "MediaInUseError",
      key,
    );
    assert.deepEqual(touched, [], key);
  }
});
