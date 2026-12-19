import AutoBrackets from './brand/AutoBrackets';
import FindPoster from './find/FindPoster';

// 큐레이터 페이지 포스터 — /find 행 카드와 같은 FindPoster(vertical)를 쓴다: 세로 포스터 먼저, 없거나 깨지면 흐린 배경 + header 원본 contain
// 2:3 칸·테두리·호버 괄호만 이 파일 몫 (스타일은 curator-mono.css의 .cp-poster)
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 게임 카드 칸은 목록(gameIndex)과 같은 느슨한 모양
export default function CuratorPoster({ game, eager = false }: { game: any; eager?: boolean }) {
  return (
    <span className="cp-poster sb-host">
      <span className="cp-clip">
        <FindPoster game={game} variant="vertical" eager={eager} />
      </span>
      <AutoBrackets />
    </span>
  );
}
