-- 우리 팟 디스코드 2단계: "어제 했어?"와 클립 담기
-- Supabase SQL Editor에서 한 번 실행. 여러 번 실행해도 안전
-- 디스코드 사용자 번호·영상 파일·영상 주소·같이 있던 사람 목록은 저장하지 않는다

create table if not exists public.pot_discord (
  pot_id uuid primary key references public.pots(id) on delete cascade,
  guild_id text not null,
  channel_id text not null,
  message_id text,
  asked_at timestamptz,
  recap_message_id text
);
create index if not exists pot_discord_channel_idx on public.pot_discord (channel_id);

create table if not exists public.pot_clips (
  pot_id uuid not null references public.pots(id) on delete cascade,
  channel_id text not null,
  message_id text not null,
  guest_hash text not null,
  recorded_at timestamptz not null,
  primary key (pot_id, message_id)
);
create index if not exists pot_clips_message_idx on public.pot_clips (channel_id, message_id);

alter table public.pot_discord enable row level security;
alter table public.pot_clips enable row level security;
revoke all on public.pot_discord, public.pot_clips from anon, authenticated;
grant select, insert, update, delete on public.pot_discord, public.pot_clips to service_role;

notify pgrst, 'reload schema';
