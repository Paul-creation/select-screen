// 2주 미션 이벤트 — 미션 스위치와 화면의 예시 데이터. 다음 미션은 이 파일과 public/mission의 사진만 바꾼다
// 전부 예시다. DB·API·Steam 조회 없음 (시안: docs/design/MissionPc.dc.html, docs/design/mobile/MissionMo.dc.html)

// true면 메인 히어로가 미션 히어로가 되고, 메인과 /find에서 겨울 테마를 끈다(겨울 데이터도 읽지 않는다). /winter-sale은 그대로다
export const MISSION_ON: boolean = true;

const P = (n: string) => `/mission/${n}`;
export const PHOTOS = {
  escape: P('dumpster-6.jpg'), // 플라밍고를 물고 도망치는 너구리 — 메인·미션 대표 사진
  trash: P('dumpster-2.jpg'),
  jail: P('dumpster-7.jpg'),
  roof: P('dumpster-5.jpg'),
  fire: P('dumpster-8.jpg'),
  peak: P('peak.jpg'),
};
export const PHOTO_ALT = {
  escape: '플라밍고를 물고 도망치는 너구리',
  trash: '쓰레기통에서 나온 너구리들',
  jail: '철창에 갇힌 너구리들',
  roof: '지붕에서 춤추는 너구리 네 마리',
  fire: '모닥불에 둘러앉은 너구리들',
  peak: '산을 향해 달리는 세 명',
};

export const GIFT = '선물 게임'; // 선물할 게임 이름이 정해지면 여기만 바꾼다

export const HOME_HERO = {
  title: ['10분 안에', '금고 털기'],
  desc: ['친구랑 하는 게임, 몇 번 하면 시들해지잖아요.', '그래서 이 악물고 덤빌 걸 2주에 하나씩 내요.'],
  button: '이번 미션 보기',
  due: 'Dumpster Gang, 1월 24일까지',
};

export const GAME_NAME = 'Dumpster Gang';
export const DEMO_NOTE = '사진은 Dumpster Gang과 PEAK의 Steam 스토어 스크린샷이고, 팀과 기록은 예시예요. Steam이나 게임사가 여는 이벤트는 아니에요.';
export const PREVIEW_ONLY = '미리보기라 아직 안 돼요';

export const OUR_TEAM = '겜하는 애들';
export const OUR_TIME = '08:26';
export const MEMBERS = [
  { name: '지우', art: P('cat.svg'), color: '#3D7BFF', ink: '#141311', nights: 10 },
  { name: '민수', art: P('robot.svg'), color: '#F4F1EA', ink: '#141311', nights: 8 },
  { name: '현우', art: P('knight.svg'), color: '#7AA6FF', ink: '#141311', nights: 3 },
  { name: '노아', art: P('tv.svg'), color: '#1D4FBF', ink: '#F4F1EA', nights: 9 },
];

// 미션 고르기. current만 도전할 수 있다
export type MissionInfo = {
  kind: 'past' | 'current' | 'locked';
  label: string; title: string; desc: string; thumbLabel: string; thumb: string | null;
  photo: 'peak' | 'escape' | null;
};
export const MISSIONS: MissionInfo[] = [
  { kind: 'past', label: '지난 미션, PEAK', title: '1시간 안에\n정상 찍기', desc: '86팀이 올랐고 3팀만 꼭대기를 봤어요.\n1등 새벽반과 추첨으로 뽑힌 등산동호회가 받아 갔어요.', thumbLabel: 'PEAK', thumb: PHOTOS.peak, photo: 'peak' },
  { kind: 'current', label: '이번 미션, Dumpster Gang', title: '10분 안에\n금고 털기', desc: '친구랑 하는 게임, 몇 번 하면 시들해지잖아요.\n그래서 이 악물고 덤빌 걸 2주에 하나씩 내요.', thumbLabel: 'Dumpster Gang', thumb: PHOTOS.escape, photo: 'escape' },
  { kind: 'locked', label: '다음 미션', title: '1월 25일에\n열려요', desc: '무슨 게임일지는 그날 알려드릴게요.', thumbLabel: '1월 25일 공개', thumb: null, photo: null },
  { kind: 'locked', label: '그다음 미션', title: '2월 8일에\n열려요', desc: '무슨 게임일지는 그날 알려드릴게요.', thumbLabel: '2월 8일 공개', thumb: null, photo: null },
];
export const DEADLINE_LINES = [`1등 한 팀, 추첨 한 팀이 ${GIFT}을 받아요`, '1월 24일 일요일 저녁 6시 마감, 밤 9시 발표'];
export const DEADLINE_SHORT = `1등과 추첨 한 팀에게 ${GIFT}을 드려요`;

// 순위표. open = 발표를 연 뒤. 열기 전에는 다른 팀의 시간과 순위를 어디에도 보이지 않는다
export type Rank = { head: string; sub: string; rows: [string, string, string][] };
export const PAST_RANK: Rank = { head: '최종 순위', sub: '86팀 중 3팀 성공', rows: [['1', '새벽반', '41:08'], ['2', OUR_TEAM, '47:32'], ['3', '등산동호회', '55:10']] };
export const SEALED_RANK: Rank = { head: '일요일 밤 9시 발표', sub: '', rows: [['', '도전한 팀', '64'], ['', '성공한 팀', '12'], ['', '1등 기록', '??:??']] };
export const OPEN_RANK: Rank = { head: '최종 순위', sub: '64팀 중 12팀 성공', rows: [['1', '새벽반', '07:41'], ['2', OUR_TEAM, OUR_TIME], ['3', '막차팟', '08:57']] };

export const STEAM_NOTE = ['Steam에서는 켠 게임, 플레이 시간,', '업적만 봐요'];
export const VS_LIMIT = '10:00';
export const CHECKS: [string, string][] = [
  ['넷이 같은 시간에 켰어요', '1월 22일 밤 10시 51분부터 11시 32분까지'],
  ['마지막 미션 업적을 땄어요', '지우, 민수, 현우, 노아 모두 11시 30분'],
  ['화면에 찍힌 시간도 맞아요', '10분 안에 끝났어요'],
];
export const DEFAULT_SAY = '현우 온 날 바로 털었어요'; // 나중에는 팀원이 직접 적는 글

export const STORY = {
  open: ['열두 번째', '밤에 털었다'],
  question: '제일 적게 온 사람은?',
  answer: '현우, 딱 세 밤',
  answerIndex: 2,
  nightsTitle: ['넷이 온 밤을', '세어봤어요'],
  fire: ['다 모인 밤은', '딱 두 번'],
  type: { time: '02:00', name: '새벽 두 시부터 강한 팀', desc: '평균 새벽 두 시에 게임을 껐어요.' },
  last: '몇 등인지는 일요일 밤 9시에',
  tag: `${OUR_TEAM}, 금고 털기`,
};

// 도전 기록. time이 있으면 성공한 팀 — 시간은 발표를 연 뒤에만 보인다. base는 반응 숫자의 바탕
export type Post = { id: number; team: string; cap: string; time: string; base: number; comments: [string, string][]; focus: string };
export const POSTS: Post[] = [
  { id: 5, team: '새벽반', cap: '성공하고 지붕에서 한 곡', time: '07:41', base: 412, comments: [[OUR_TEAM, '일요일에 보자'], ['감방동기', '우리는 저기 못 올라가봄']], focus: '60%' },
  { id: 7, team: '감방동기', cap: '둘은 갇히고 둘은 놀림', time: '', base: 388, comments: [['민수', '야 웃지 말고 열어줘'], ['새벽반', '구하러 가는 사람이 제일 먼저 잡혀요']], focus: '46%' },
  { id: 6, team: '플라밍고단', cap: '플라밍고 들고 튀다가 잡힘', time: '', base: 351, comments: [['플라밍고단', '이건 못 놓고 가겠더라'], ['뚫어뻥파', '무기로 쓰지 그랬어']], focus: '36%' },
  { id: 1, team: '뚫어뻥파', cap: '뚫어뻥 들고 제일 진지함', time: '', base: 274, comments: [['노아', '표정이 이미 대장'], ['불멍팟', '저걸로 뭘 하려고 했어요?']], focus: '46%' },
  { id: 2, team: '고깔모자단', cap: '진짜 겨우 성공', time: '09:52', base: 233, comments: [['현우', '얼마나 겨우였어요?'], ['커피도둑', '모자 어디서 훔쳤어요']], focus: '52%' },
  { id: 3, team: '커피도둑', cap: '커피만 마시려고 했는데', time: '', base: 198, comments: [['지우', '미션은요...'], ['커피도둑', '아 맞다 미션']], focus: '58%' },
  { id: 8, team: '불멍팟', cap: '실패 기념 마시멜로', time: '', base: 176, comments: [['감방동기', '여기가 진짜 승자'], ['새벽반', '자리 있어요?']], focus: '38%' },
  { id: 4, team: '눈싸움단', cap: '눈싸움하다 미션 까먹음', time: '', base: 162, comments: [['노아', '분홍색 누구야'], ['눈싸움단', '저요']], focus: '46%' },
  { id: 9, team: OUR_TEAM, cap: '비 와도 샌드위치는 사수', time: OUR_TIME, base: 152, comments: [['새벽반', '일요일에 봐요'], ['현우', '내가 온 날이잖아']], focus: '46%' },
];
export const postImage = (id: number) => P(`dumpster-${id}.jpg`);
export const REACTIONS: [string, number][] = [['웃겨요', 0.5], ['아깝다', 0.3], ['미쳤다', 0.2]];
export const ME_NAME = '지우'; // 댓글을 남기면 붙는 이름

// 우리 판 — 14일(1월 11일부터) 동안 밤마다 온 사람. 줄 순서는 MEMBERS
export const BOARD_START_DAY = 11;
export const OUR_NIGHTS = ['11101101111100', '10111001011100', '00100001000100', '11011101011100'];
export const SUCCESS_DAY = 11; // 0부터 — 성공한 밤
export const NIGHT_LINES = ['첫날부터 현우 없음', '둘이서 넷인 척함', '현우 왔더니 노아가 없음', '지우 없으니까 조용함', '셋이서 현우 얘기만 함', '둘이서 또 넷인 척함', '아무도 안 옴, 단톡방도 조용', '넷 다 왔는데 현우부터 잡힘', '지우 혼자 켰다가 그냥 끔', '“현우 언제 와” 스물세 번', '내일은 꼭 넷이 오기로 함', `넷 다 온 날 바로 털었다, ${OUR_TIME}`, '다들 뻗음', '일요일 밤 9시만 기다림'];
export const BOARD_TITLE = '열두 번째 밤에 털었어요';
export const BOARD_NOTE = '파란 칸은 그날 밤 온 사람, 흰 줄은 성공한 밤이에요.';

// 다른 팀의 판. nights = 4명 × 14일, success = [성공한 날, 시간]
export const OTHER_TEAMS: { team: string; nights: string; success?: [number, string] }[] = [
  { team: OUR_TEAM, nights: OUR_NIGHTS.join(''), success: [SUCCESS_DAY, OUR_TIME] },
  { team: '새벽반', nights: '11111000000000111110000000001111100000000011111000000000', success: [4, '07:41'] },
  { team: '고깔모자단', nights: '00000110000011000001100000110000011000001100000110000011', success: [12, '09:52'] },
  { team: '감방동기', nights: '11111111111111111111111111111111111111111111111111111111' },
  { team: '플라밍고단', nights: '10000000000000100000000000001000000000000010000000000000' },
  { team: '뚫어뻥파', nights: '11001100110011111111111111110011001100110011001100110011' },
  { team: '커피도둑', nights: '10101010101010010101010101011010101010101001010101010101' },
  { team: '불멍팟', nights: '00000110000011000001100000110000011000001100000000000000' },
  { team: '눈싸움단', nights: '11110000000000111000000000001100000000000010000000000000' },
  { team: '야간근무조', nights: '11100111001110111001110011100111001110011101110011100111', success: [9, '09:31'] },
  { team: '모자수집가', nights: '00010001000100001000100010000100010001000010001000100010' },
  { team: '막차팟', nights: '00000000111111000000001111110000000011111100000000111111', success: [13, '08:57'] },
];

// 일요일 발표 — 3등 → 2등 → 1등 → 추첨
export const SEALED = { title: ['1등이 누군지', '아무도 몰라요'], when: '일요일 밤 9시', desc: ['12팀이 성공했어요. 몇 등인지는 그때', '다 같이 열어봐요. 미리 알면 재미없잖아요.'] };
export const PODIUM = [
  { rank: '3등', team: '막차팟', time: '08:57', line: '마감 직전에 털었어요', photo: 'trash' as const, focus: '52%', next: '2등 열기' },
  { rank: '2등', team: OUR_TEAM, time: OUR_TIME, line: '열두 번째 밤에 털었어요', photo: 'fire' as const, focus: '40%', next: '1등 열기' },
  { rank: '1등', team: '새벽반', time: '07:41', line: `넷 다 ${GIFT}을 받아요`, photo: 'roof' as const, focus: '62%', next: '한 팀 더 뽑기' },
];
export const DRAW = {
  title: ['한 팀 더', '뽑아요'], desc: ['성공한 팀이면 몇 등이든 똑같은 확률이에요.', '1등은 이미 받아서 빠져요.'],
  teams: ['새벽반', OUR_TEAM, '막차팟', '야간근무조', '퇴근하고한판', '한판만더', '형제들', '고깔모자단', '지각대장들', '라면먹고옴', '길치연합', '문열어줘'],
  winner: 7, winnerTitle: ['고깔모자단도', '받아요'], winnerDesc: ['12등이지만 성공했으니까요.', `넷 다 ${GIFT}을 받아요.`],
  spin: [4, 9, 2, 6, 11, 3, 8, 5, 10, 1, 6, 9, 3, 7],
};

// 우리 판 → 기록
export const MEMORIES = [
  { date: '1/14', text: `금고 털기 성공, ${OUR_TIME}` }, { date: '1/12', text: '둘은 갇히고 둘은 놀린 밤' }, { date: '1/5', text: '눈싸움만 하다 끝난 밤' },
  { date: '12/28', text: '현우가 세 번째 지각한 밤' }, { date: '12/14', text: '처음으로 넷이 다 모인 밤' },
];

export const MOODS = ['계속 웃었어요', '소리 질렀어요', '서로 탓했어요', '시간이 사라졌어요'];
export const FRIEND_ANSWERS: { name: string; yes: boolean | null }[] = [ // null = 내가 방금 고른 답
  { name: '지우', yes: null }, { name: '민수', yes: true }, { name: '현우', yes: false }, { name: '노아', yes: true },
];
export const SCORE = { percent: 91, line: '또 하고 싶대요', voters: '친구랑 같이 해본 129명이 답했어요.', bestTitle: '네 명일 때 제일 재밌대요', bars: [['2명', 14], ['3명', 25], ['4명', 61]] as [string, number][] };
