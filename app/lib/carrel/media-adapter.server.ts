// Carrel's media group: site-api's mediaLibrary over the standard `media` tables (d1MediaStore) and the MEDIA bucket, served at /media/<key>.
// `usage` reports every upload the page's code names (app/data/content.ts), so a delete of one in use is refused before it touches R2. Keys: uploads/<yyyy>/<mm>/<name>-<hash>.<ext>; overwritten bytes stay under history/<key>/<hash>, never served.
import {
  pictureLimits,
  PICTURE_RESIZE,
  d1MediaStore,
  datedKey,
  mediaLibrary,
  type MediaAdapter,
} from "@dustinedwards/site-api";
import { FLAGSHIP, TEAM } from "~/data/content";
import { mediaUrl, UPLOAD_PREFIX } from "~/lib/media/images";
import { suggestFor } from "~/lib/media/suggest.server";

/** Each upload the page's code names, by library key, with where it is used. */
type MediaUse = { type: string; id: string; title: string; detail: string };

export function codeUploadUses(): Map<string, MediaUse[]> {
  const uses = new Map<string, MediaUse[]>();
  const add = (src: string, title: string, detail: string) => {
    const key = src.replace(/^\//, "");
    if (!key.startsWith(UPLOAD_PREFIX)) return;
    uses.set(key, [
      ...(uses.get(key) ?? []),
      { type: "page", id: "app/data/content.ts", title, detail },
    ]);
  };
  add(FLAGSHIP.photo.src, FLAGSHIP.title, "Home page, grant review card");
  for (const member of TEAM) add(member.photo.src, member.name, "Home page, team card");
  return uses;
}

export function carrelMediaAdapter(env: Env): MediaAdapter {
  return mediaLibrary({
    store: d1MediaStore(env.DB),
    bucket: env.MEDIA,
    images: env.IMAGES,
    limits: pictureLimits(),
    url: mediaUrl,
    key: datedKey(UPLOAD_PREFIX),
    resize: PICTURE_RESIZE,
    history: { bucket: env.MEDIA, prefix: "history/" },
    usage: async (keys) => {
      const uses = codeUploadUses();
      if (!keys) return uses;
      return new Map(
        keys.flatMap((key) => (uses.has(key) ? [[key, uses.get(key)!] as const] : [])),
      );
    },
    suggest: (picture, id) => suggestFor(env, picture, id),
  });
}
