import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GET } from '../src/app/api/config/route.js';
import { POST } from '../src/app/api/realtime/session/route.js';
import { getImageModel, getRealtimeModel } from '../src/lib/modelConfig.mjs';

const example = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
const defaults = Object.fromEntries(example.trim().split(/\r?\n/).map((line) => line.split('=')));

test('models read defaults and current environment values', (t) => {
  t.mock.property(process, 'env', { ...process.env, OPENAI_REALTIME_MODEL: ' ', OPENAI_IMAGE_MODEL: ' ' });
  assert.equal(getRealtimeModel(), defaults.OPENAI_REALTIME_MODEL);
  assert.equal(getImageModel(), defaults.OPENAI_IMAGE_MODEL);

  process.env.OPENAI_REALTIME_MODEL = ' test-voice ';
  process.env.OPENAI_IMAGE_MODEL = ' test-art ';
  assert.equal(getRealtimeModel(), 'test-voice');
  assert.equal(getImageModel(), 'test-art');
});

test('config exposes the voice model only', async () => {
  assert.deepEqual(await GET().json(), { model: getRealtimeModel() });
});

const offer = 'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n';
function request(body = offer) {
  return new Request('https://example.test/api/realtime/session?topic=cafe&voiceStyle=energetic', {
    method: 'POST',
    body,
  });
}

test('session forwards the selected role, model and voice and returns SDP', async (t) => {
  t.mock.property(process, 'env', { ...process.env, OPENAI_API_KEY: 'test-credential' });
  t.mock.method(globalThis, 'fetch', async (url, { headers, body }) => {
    assert.equal(url, 'https://api.openai.com/v1/realtime/calls');
    assert.equal(headers.Authorization, 'Bearer test-credential');
    assert.equal(body.get('sdp'), offer);
    const session = JSON.parse(body.get('session'));
    assert.equal(session.model, getRealtimeModel());
    assert.equal(session.audio.output.voice, 'verse');
    assert.match(session.instructions, /커피숍놀이/);
    return new Response('v=0\r\n', { status: 201 });
  });

  const result = await POST(request());
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('content-type'), 'application/sdp');
  assert.equal(await result.text(), 'v=0\r\n');
});

test('session rejects invalid offers and strips upstream errors', async (t) => {
  t.mock.property(process, 'env', { ...process.env, OPENAI_API_KEY: 'test-credential' });
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('test-credential', { status: 401 }));
  assert.equal((await POST(request('bad offer'))).status, 400);
  assert.equal(fetch.mock.callCount(), 0);
  const result = await POST(request());
  assert.equal(result.status, 502);
  assert.doesNotMatch(await result.text(), /test-credential/);
});

test('all six topic cards use generated WebP illustrations', () => {
  const dir = new URL('../public/topics/', import.meta.url);
  const expected = ['cafe.webp', 'chef.webp', 'hospital.webp', 'picnic.webp', 'salon.webp', 'shoe.webp'];
  assert.deepEqual(readdirSync(dir).sort(), expected);
  for (const file of expected) {
    const image = readFileSync(new URL(file, dir));
    assert.ok(image.length > 10_240);
    assert.equal(image.toString('ascii', 8, 12), 'WEBP');
  }
});
