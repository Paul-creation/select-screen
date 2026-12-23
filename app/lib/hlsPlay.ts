// 스팀 트레일러(HLS .m3u8)를 <video>에 붙여 재생한다 — SteamVideo(상세)와 메인 겨울 세일 히어로가 같이 쓴다
// - 사파리·최신 크롬처럼 HLS를 바로 트는 브라우저는 video.src로, 아니면 hls.js를 그때 불러서 재생
// - 반환한 함수를 부르면 정리(hls.js 해제·중단)한다. 못 불러오면 onFail, 재생이 막히면(소리 없이도 자동 재생 거부 등) onPlayFail
export function attachHls(video: HTMLVideoElement, url: string, opts: { onFail?: () => void; onPlayFail?: () => void; shouldPlay?: () => boolean } = {}): () => void {
  // shouldPlay: 준비된 순간에 재생해도 되는지(화면 밖이면 안 함). 없으면 항상 재생
  // 소스를 바로 바꿔서 끊긴 경우(AbortError)는 실패가 아니다
  const play = () => {
    if (opts.shouldPlay && !opts.shouldPlay()) return;
    video.play().catch((e) => { if (e?.name !== 'AbortError') opts.onPlayFail?.(); });
  };
  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = url;
    play();
    return () => { video.removeAttribute('src'); video.load(); };
  }
  let hls: { destroy: () => void } | null = null;
  let cancelled = false;
  import('hls.js').then(({ default: Hls }) => {
    if (cancelled) return;
    if (!Hls.isSupported()) return opts.onFail?.();
    const h = new Hls();
    hls = h;
    h.on(Hls.Events.ERROR, (_e, data) => { if (data.fatal) opts.onFail?.(); });
    h.loadSource(url);
    h.attachMedia(video);
    h.on(Hls.Events.MANIFEST_PARSED, play);
  }).catch(() => opts.onFail?.());
  return () => { cancelled = true; hls?.destroy(); };
}
