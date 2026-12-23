import type { Cover } from '../../../lib/homeMain';

// 가로 이미지 후보 순서: 저장된 가로 이미지(해시 포함) → 조립한 스팀 주소(해시 없음, 새 게임은 404) → 없으면 칸을 비움 (MosaicImg가 앞에서부터 시도)
export const wideSrcs = (c: Cover): string[] => [c.wide, c.appid ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${c.appid}/header.jpg` : null].filter((s): s is string => !!s);
