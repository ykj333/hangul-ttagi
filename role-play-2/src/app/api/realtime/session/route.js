import { createHash } from 'node:crypto';
import { makeInstructions } from '../../../../lib/instructions.mjs';
import { getRealtimeModel } from '../../../../lib/modelConfig.mjs';

export const maxDuration = 60;

function sessionError(error, status) {
  return Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return sessionError('이 페이지에서 음성 연결을 시작해 주세요.', 403);
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return sessionError('서버에 OPENAI_API_KEY를 설정해 주세요.', 503);

  const sdp = await request.text();
  if (sdp.length > 65_536 || !sdp.startsWith('v=0') || !sdp.includes('\nm=audio ')) {
    return sessionError('올바른 음성 연결 요청이 필요해요.', 400);
  }

  const params = new URL(request.url).searchParams;
  const topic = params.get('topic') || 'hospital';
  const voiceStyle = params.get('voiceStyle') || 'calm';
  const session = {
    type: 'realtime',
    model: getRealtimeModel(),
    instructions: makeInstructions(topic, voiceStyle),
    audio: {
      output: { voice: voiceStyle === 'energetic' ? 'verse' : 'shimmer' },
      input: {
        turn_detection: { type: 'server_vad', threshold: 0.55, silence_duration_ms: 700 },
      },
    },
  };

  const body = new FormData();
  body.set('sdp', sdp);
  body.set('session', JSON.stringify(session));

  const client = request.headers.get('x-vercel-forwarded-for')?.split(',')[0] || 'local-client';
  const safetyId = createHash('sha256').update(client).digest('hex');

  try {
    const upstream = await fetch('https://api.openai.com/v1/realtime/calls', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'OpenAI-Safety-Identifier': safetyId },
      body,
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(52_000)]),
    });

    if (!upstream.ok) {
      await upstream.body?.cancel();
      if (upstream.status === 401 || upstream.status === 403) {
        return sessionError('서버의 OpenAI 키와 모델 사용 권한을 확인해 주세요.', 502);
      }
      if (upstream.status === 429) return sessionError('잠시 쉬었다가 다시 시도해 주세요.', 429);
      return sessionError('AI와 음성 연결을 시작하지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502);
    }

    return new Response(await upstream.text(), {
      headers: { 'Content-Type': 'application/sdp', 'Cache-Control': 'no-store' },
    });
  } catch {
    return sessionError('음성 서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502);
  }
}
