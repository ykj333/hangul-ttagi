import { getRealtimeModel } from '../../../lib/modelConfig.mjs';

export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ model: getRealtimeModel() }, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
