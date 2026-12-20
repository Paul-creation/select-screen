'use client';

import { useEffect, useRef, useState } from 'react';

// 모자이크 한 칸 — 후보 주소를 앞에서부터 시도하고, 다 실패하면 이미지 없이 카드 배경색으로 비운다(깨진 이미지 아이콘 방지)
export default function MosaicImg({ srcs }: { srcs: string[] }) {
  const [idx, setIdx] = useState(0);
  const ref = useRef<HTMLImageElement>(null);
  const src = srcs[idx];
  // hydration 전에 이미 실패한 이미지는 onError가 안 불리므로 한 번 더 확인
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setIdx((i) => i + 1);
  }, [idx]);
  if (!src) return <span />;
  // eslint-disable-next-line @next/next/no-img-element -- 이미지 최적화 안 씀(next.config images.unoptimized)
  return <img key={src} ref={ref} src={src} alt="" loading="lazy" decoding="async" onError={() => setIdx((i) => i + 1)} />;
}
