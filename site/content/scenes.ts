import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

type Side = 'before' | 'after';
interface Scene {
  size: [number, number];
  /** File name and alt text. */
  before: [string, string];
  after: [string, string];
}

/** The demo pictures. `npm run photos` can add a photo for some of them. */
export const scenes: Record<string, Scene> = {
  valley: {
    size: [1600, 900],
    before: ['valley-day', 'Lake house in a mountain valley by day'],
    after: ['valley-night', 'The same valley at night, with lit windows'],
  },
  room: {
    size: [1200, 800],
    before: ['room-before', 'Run-down room with bare brick and rubble on the floor'],
    after: ['room-after', 'The renovated room with a sofa, lamp and plant'],
  },
  house: {
    size: [1200, 800],
    before: ['house-plan', 'Blueprint of a house'],
    after: ['house-built', 'The finished house with a garden'],
  },
  season: {
    size: [1200, 800],
    before: ['season-summer', 'Country lane with a green tree in summer'],
    after: ['season-winter', 'The same lane and bare tree under snow'],
  },
  product: {
    size: [1200, 800],
    before: ['product-scene', 'Armchair in front of a cluttered wall'],
    after: ['product-cutout', 'The armchair alone, with a transparent background'],
  },
  shop: {
    size: [1200, 800],
    before: ['shop-wireframe', 'Wireframe of a plant shop page'],
    after: ['shop-design', 'Finished design of the plant shop page'],
  },
  app: {
    size: [1200, 800],
    before: ['app-light', 'Travel dashboard in its light theme'],
    after: ['app-dark', 'The same dashboard in its dark theme'],
  },
};

/** A photo wins over the drawing, but only when both sides have one. */
export function source(name: string, side: Side): string {
  const scene = scenes[name];
  if (!scene) throw new Error(`Unknown scene: ${name}`);
  const photo = (file: string) =>
    existsSync(fileURLToPath(new URL(`../public/photos/${file}.webp`, import.meta.url)));
  return photo(scene.before[0]) && photo(scene.after[0])
    ? `/photos/${scene[side][0]}.webp`
    : `/${scene[side][0]}.svg`;
}

/** `{{room}}` becomes both images, `{{room.after class="x"}}` one, `{{url room.after}}` its address. */
export const fillScenes = (html: string, lazy = true): string =>
  html.replace(
    /( *)\{\{(url )?(\w+)(?:\.(before|after))?([^}]*)\}\}/g,
    (_, indent: string, url: string, name: string, side: Side | undefined, extra: string) => {
      if (url) return indent + source(name, side!);
      return (side ? [side] : (['before', 'after'] as const))
        .map((s) => {
          const src = source(name, s);
          const { size, [s]: file } = scenes[name]!;
          return `${indent}<img src="${src}" alt="${file[1]}" width="${size[0]}" height="${size[1]}"${lazy ? ' loading="lazy"' : ''}${extra}>`;
        })
        .join('\n');
    },
  );
