export function currentPlayer(videoId: string) {
  if (!videoId || new URL(location.href).searchParams.get('v') !== videoId) return null;
  const watch = document.querySelector('ytd-watch-flexy:not([hidden])');
  if (watch?.getAttribute('video-id') !== videoId) return null;
  return watch.querySelector<HTMLVideoElement>('#movie_player:not(.ad-showing) video.html5-main-video');
}

export function seek(videoId: string, ms: number) {
  const video = currentPlayer(videoId);
  if (!video || !Number.isFinite(ms) || ms < 0) return;
  const seconds = ms / 1000;
  for (let i = 0; i < video.seekable.length; i++) {
    if (video.seekable.start(i) <= seconds && seconds <= video.seekable.end(i)) {
      video.currentTime = seconds;
      return;
    }
  }
}
