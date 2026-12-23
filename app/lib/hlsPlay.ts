// 스팀 트레일러(HLS .m3u8)를 <video>에 붙여 재생한다 — SteamVideo(상세)와 메인 겨울 세일 히어로가 같이 쓴다
// - 사파리·최신 크롬처럼 HLS를 바로 트는 브라우저는 video.src로, 아니면 hls.js를 그때 불러서 재생
// - 반환한 함수를 부르면 정리(hls.js 해제·중단)한다. 못 불러오면 onFail, 재생이 막히면(소리 없이도 자동 재생 거부 등) onPlayFail
// sharp: 메인 히어로 창처럼 크기가 정해진 칸 — 처음부터 칸 크기에 맞는 화질로 시작하고(기본은 가장 낮은 화질로 시작해 처음 몇 초가 뭉개짐), 칸 크기(화면 배율 포함)보다 큰 화질은 받지 않는다
export function attachHls(video: HTMLVideoElement, url: string, opts: { onFail?: () => void; onPlayFail?: () => void; shouldPlay?: () => boolean; sharp?: boolean } = {}): () => void {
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
    const h = new Hls(opts.sharp ? { capLevelToPlayerSize: true, autoStartLoad: false } : undefined);
    hls = h;
    h.on(Hls.Events.ERROR, (_e, data) => { if (data.fatal) opts.onFail?.(); });
    h.loadSource(url);
    h.attachMedia(video);
    h.on(Hls.Events.MANIFEST_PARSED, () => {
      if (opts.sharp) {
        h.startLevel = startLevelFor(h.levels.map((l) => l.width || 0), video.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
        h.startLoad();
      }
      play();
    });
  }).catch(() => opts.onFail?.());
  return () => { cancelled = true; hls?.destroy(); };
}

// 칸 폭(px, 화면 배율 포함)을 채우는 가장 낮은 화질의 번호 — 그런 화질이 없으면 가장 큰 것. 폭 정보가 없는 화질(0)이 섞이면 -1(자동). 순수 함수
export function startLevelFor(widths: number[], target: number): number {
  if (!widths.length || widths.some((w) => !(w > 0)) || !(target > 0)) return -1;
  let best = -1;
  let bestW = Infinity;
  let max = 0;
  let maxI = 0;
  widths.forEach((w, i) => {
    if (w > max) { max = w; maxI = i; }
    if (w >= target && w < bestW) { best = i; bestW = w; }
  });
  return best >= 0 ? best : maxI;
}
