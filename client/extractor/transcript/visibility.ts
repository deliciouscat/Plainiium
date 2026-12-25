// This runs in the page world. Unknown, restricted and live videos stay personal.
export async function isPublicVideo(videoId: string): Promise<boolean> {
  for (let i = 0; i < 10; i++) {
    const player = document.querySelector<HTMLElement & {
      getPlayerResponse?: () => {
        videoDetails?: { videoId: string; isPrivate?: boolean; isLiveContent?: boolean };
        microformat?: { playerMicroformatRenderer?: { isUnlisted?: boolean } };
        playabilityStatus?: { status?: string };
      };
    }>('#movie_player');
    const response = player?.getPlayerResponse?.();
    const details = response?.videoDetails;
    if (details?.videoId !== videoId) {
      await new Promise(resolve => setTimeout(resolve, 200));
      continue;
    }
    return details.isPrivate === false && !details.isLiveContent &&
      response?.playabilityStatus?.status === 'OK' &&
      response.microformat?.playerMicroformatRenderer?.isUnlisted === false;
  }
  return false;
}
