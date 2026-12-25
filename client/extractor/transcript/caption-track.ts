import type { Segment } from '../../domain/timeline';

// Executed in the watch tab's MAIN world. Keep this function self-contained.
export async function readCaptions(videoId: string): Promise<Segment[] | 'no-tracks'> {
  if (new URL(location.href).searchParams.get('v') !== videoId) return [];
  type Track = { baseUrl: string; kind?: string };
  const player = document.querySelector<HTMLElement & {
    getPlayerResponse?: () => {
      playabilityStatus?: { status: string };
      videoDetails?: { videoId: string };
      captions?: { playerCaptionsTracklistRenderer?: { captionTracks?: Track[] } };
    };
  }>('#movie_player');
  const response = player?.getPlayerResponse?.();
  if (response?.videoDetails?.videoId !== videoId) return [];
  const tracks = response.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
  const track = tracks.find(t => t.kind !== 'asr') ?? tracks[0];
  if (!track) return response.playabilityStatus?.status === 'OK' ? 'no-tracks' : [];
  const url = new URL(track.baseUrl);
  if (url.origin !== location.origin || url.pathname !== '/api/timedtext') return [];
  url.searchParams.set('fmt', 'json3');
  const captions = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!captions.ok) return [];
  const data: { events?: { tStartMs: number; segs?: { utf8: string }[] }[] } = await captions.json();
  return (data.events ?? []).flatMap(({ tStartMs, segs }, id) => {
    const text = segs?.map(s => s.utf8).join('').trim();
    return text && Number.isSafeInteger(tStartMs) && tStartMs >= 0 ? [{ id, startMs: tStartMs, text }] : [];
  });
}
