import { mkdir, stat, writeFile } from 'node:fs/promises';
import { getImageModel } from '../src/lib/modelConfig.mjs';
import { loadLocalKey } from './local-key.mjs';

const scenes = {
  hospital: 'Sky-blue palette. At a pretend clinic, a smiling Korean child with a toy stethoscope listens to the chest of a teddy bear sitting on a padded examination table.',
  picnic: 'Mint and soft yellow palette. Two smiling Korean children play house indoors, serving a plate of toy food at a little table in a cozy play kitchen.',
  cafe: 'Apricot and pale peach palette. At a pretend cafe counter, a Korean child in an apron hands a cup with a straw to a smiling child customer, with one pastry on the counter.',
  salon: 'Rose pink palette. A Korean child plays hairdresser and gently combs the hair of a smiling child in a salon cape, with a simple round mirror behind them.',
  shoe: 'Soft lavender palette. A Korean child sitting on a low bench tries on a bright purple sneaker, while a second child holds its matching shoe. Two shoes on a small shop shelf.',
  chef: 'Butter yellow and light coral palette. A Korean child in a white chef hat stirs a pan of colorful vegetables, and a second smiling child holds a plate at a pretend restaurant counter.',
};

const apiKey = loadLocalKey();
if (!apiKey) throw new Error('Set OPENAI_API_KEY or add OPENAI_API_KEY.txt to the repository root.');

const output = new URL('../public/topics/', import.meta.url);
await mkdir(output, { recursive: true });

const results = await Promise.allSettled(Object.entries(scenes).map(async ([id, scene]) => {
  const file = new URL(`${id}.webp`, output);
  if (!process.argv.includes('--force') && (await stat(file).catch(() => null))?.size > 10_240) return;

  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: getImageModel(),
      prompt: `${scene} Square Korean preschool picture-book illustration. Soft paper-cut shapes with subtle gouache texture, clear silhouettes, warm rounded faces, and uncluttered composition. Center the main action inside the middle 78% with a quiet matching background reaching all edges. Clearly readable as a small role-play icon. Six illustrations in this series share this visual treatment. No text, letters, numbers, symbols, logos, title, panel dividers, or watermark.`,
      size: '1024x1024',
      complexity: 'medium',
      quality: 'medium',
      output_format: 'webp',
      output_compression: 80,
    }),
    signal: AbortSignal.timeout(300_000),
  });
  const payload = await response.json();
  if (!response.ok) {
    const code = payload.error?.code;
    const reason = typeof code === 'string' && /^[a-z_]+$/.test(code) ? ` ${code}` : '';
    throw new Error(`${id}: OpenAI HTTP ${response.status}${reason}`);
  }

  const image = Buffer.from(payload.data?.[0]?.b64_json || '', 'base64');
  if (image.length <= 10_240 || image.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error(`${id}: expected a WebP image larger than 10 KB`);
  }
  await writeFile(file, image);
  console.log(`${id}.webp (${image.length} bytes)`);
}));

for (const result of results) {
  if (result.status === 'rejected') {
    console.error(result.reason.message);
    process.exitCode = 1;
  }
}
