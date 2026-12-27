// Makes photos for the demo site with Runway. This costs credits.
// Put RUNWAYML_API_SECRET in .env (ignored by git), then: npm run photos [scene …]
// The site uses a photo pair as soon as both files exist, and the drawing otherwise.
import { access, mkdir, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const api = 'https://api.dev.runwayml.com/v1';
const folder = 'site/public/photos';
const model = 'nano_banana_3';
const edit =
  'Edit this exact photo. Keep the camera position, framing, lens and every outline in the same place so both photos line up. ';

/** The second photo is an edit of the first, so the two line up. */
const scenes = {
  valley: {
    ratio: '2720:1530',
    files: ['valley-day', 'valley-night'],
    prompts: [
      'Wide landscape photo of a small wooden lake house on the far shore of a calm alpine lake, slightly right of center in the lower half, pine trees and snowy mountains behind it. Bright clear day. The upper third is plain, empty light blue sky. No people, no text.',
      `${edit}It is now a clear night: dark navy sky with fine stars and no moon, the mountains barely lit, warm light in the windows of the house reflected in the lake.`,
    ],
  },
  room: {
    ratio: '2496:1664',
    files: ['room-before', 'room-after'],
    prompts: [
      'Interior photo, straight-on view of one wall of an empty run-down living room: central window, peeling plaster with bare brick, worn wooden floor with some rubble. Soft daylight. No people, no text.',
      `${edit}The same room is now fully renovated: smooth pale green wall, restored window with light curtains, sanded oak floor, a teal sofa under the window, a floor lamp on the left and a large potted plant on the right.`,
    ],
  },
  house: {
    ratio: '2496:1664',
    files: ['house-built', 'house-plan'],
    prompts: [
      'Architecture photo, straight front view of a modern two-part family house with a gabled white volume on the left and a flat-roofed wood-clad volume on the right, small garden, clear sky. No people, no text.',
      `${edit}Turn it into an architect's blueprint: fine white line drawing of the same house on a deep blue background with a faint grid. No text.`,
    ],
  },
  season: {
    ratio: '2496:1664',
    files: ['season-summer', 'season-winter'],
    prompts: [
      'Landscape photo of a country lane leading to a small red farmhouse in the distance on the left, a wooden fence, and one large leafy tree on the right. Green summer fields, blue sky. No people, no text.',
      `${edit}It is now deep winter: snow on the fields, lane, fence and roof, the tree is bare with snow on its branches, pale grey sky.`,
    ],
  },
};

const secret = process.env.RUNWAYML_API_SECRET;
if (!secret) {
  console.error('RUNWAYML_API_SECRET is missing. Add it to .env in the project folder.');
  process.exit(1);
}

async function call(path, body) {
  const response = await fetch(api + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${secret}`,
      'X-Runway-Version': '2024-11-06',
      'Content-Type': 'application/json',
    },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Runway ${response.status}: ${await response.text()}`);
  return response.json();
}

async function generate(promptText, ratio, reference) {
  const { id } = await call('/text_to_image', {
    model,
    promptText,
    ratio,
    ...(reference && { referenceImages: [{ uri: reference }] }),
  });
  for (;;) {
    await new Promise((done) => setTimeout(done, 4000));
    const task = await call(`/tasks/${id}`);
    if (task.status === 'SUCCEEDED') return task.output[0];
    if (['FAILED', 'CANCELLED'].includes(task.status)) {
      throw new Error(`Task ${id}: ${task.failure ?? task.status}`);
    }
  }
}

async function save(url, name) {
  const temporary = join(tmpdir(), `compare-slide-${name}`);
  await writeFile(temporary, Buffer.from(await (await fetch(url)).arrayBuffer()));
  await run('cwebp', [
    '-quiet',
    '-q',
    '80',
    '-resize',
    '2000',
    '0',
    temporary,
    '-o',
    `${folder}/${name}.webp`,
  ]);
}

const exists = (path) =>
  access(path).then(
    () => true,
    () => false,
  );

const wanted = process.argv.slice(2);
await mkdir(folder, { recursive: true });
const results = await Promise.allSettled(
  Object.entries(scenes)
    .filter(([name]) => !wanted.length || wanted.includes(name))
    .map(async ([name, { ratio, files, prompts }]) => {
      // Naming a scene makes it again. Otherwise finished ones are kept.
      const done = await Promise.all(files.map((file) => exists(`${folder}/${file}.webp`)));
      if (!wanted.length && done.every(Boolean)) return;
      const first = await generate(prompts[0], ratio);
      const second = await generate(prompts[1], ratio, first);
      await Promise.all([save(first, files[0]), save(second, files[1])]);
      console.log(`ok   ${name}`);
    }),
);
for (const { reason } of results.filter(({ status }) => status === 'rejected')) {
  console.error(`FAIL ${reason.message}`);
  process.exitCode = 1;
}
