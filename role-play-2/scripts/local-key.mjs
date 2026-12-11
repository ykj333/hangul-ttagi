import { readFileSync } from 'node:fs';

export function loadLocalKey() {
  try {
    const key = readFileSync(new URL('../../OPENAI_API_KEY.txt', import.meta.url), 'utf8')
      .trim()
      .replace(/^OPENAI_API_KEY\s*=\s*/, '')
      .replace(/^(['"])([\s\S]*)\1$/, '$2')
      .trim();
    if (key) process.env.OPENAI_API_KEY = key;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  return process.env.OPENAI_API_KEY?.trim();
}
