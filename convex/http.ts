import { httpActionGeneric, httpRouter } from 'convex/server';
import { openRouter } from './videoAnalysis';
import { streamTimeline } from './timelineStream';

const http = httpRouter();
http.route({
  path: '/timeline',
  method: 'POST',
  handler: httpActionGeneric(async (ctx, request) => {
    if (!await ctx.auth.getUserIdentity()) return new Response(null, { status: 401 });
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) return new Response(null, { status: 503 });
    const input = await request.json();
    const response = await openRouter(input, key, true);
    if (!response.body) return new Response(null, { status: 502 });
    return new Response(streamTimeline(response.body, input.segments), {
      headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' },
    });
  }),
});
export default http;
