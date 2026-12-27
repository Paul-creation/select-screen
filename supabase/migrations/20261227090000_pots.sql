-- "우리 팟" (링크로 모여 게임 하나 고르기)
-- Supabase SQL Editor에서 한 번 실행. 여러 번 실행해도 안전하게 작성 (기존 데이터는 지우거나 바꾸지 않음)
--
--  - users 표처럼 브라우저 키(anon·authenticated)는 전부 막고 서버(service role)로만 읽고 쓴다 (정책 없음)
--  - 로그인한 사람은 user_id만 저장한다. 이름·사진은 users에서 읽는다
--  - 손님은 httpOnly 쿠키 값의 해시(guest_hash)만 저장한다
--  - 회원 탈퇴(users 행 삭제) → 참가 기록·반응·한마디가 on delete cascade로 같이 지워지고, 만든 팟은 만든 사람 칸만 비워진다

create table if not exists public.pots (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Za-z0-9_-]{16}$'),
  creator_user_id uuid references public.users(id) on delete set null,
  creator_guest_hash text,
  status text not null default 'open' check (status in ('open', 'picked')),
  picked_game_id uuid references public.games(id) on delete set null,
  picked_at timestamptz,
  seed text not null,
  created_at timestamptz not null default now(),
  check (creator_user_id is null or creator_guest_hash is null)
);
create index if not exists pots_created_at_idx on public.pots (created_at);
create index if not exists pots_creator_guest_idx on public.pots (creator_guest_hash) where creator_guest_hash is not null;

create table if not exists public.pot_members (
  id uuid primary key default gen_random_uuid(),
  pot_id uuid not null references public.pots(id) on delete cascade,
  user_id uuid references public.users(id) on delete cascade,
  guest_hash text,
  name text check (name is null or char_length(name) between 1 and 12),
  avatar_no smallint not null default 1 check (avatar_no between 1 and 4),
  status text not null check (status in ('now', 'later', 'pass')),
  from_time text check (from_time is null or from_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  created_at timestamptz not null default now(),
  check ((user_id is null) <> (guest_hash is null)),
  check ((user_id is null) = (name is not null)),
  check ((status = 'later') = (from_time is not null)),
  unique (pot_id, user_id),
  unique (pot_id, guest_hash)
);
create index if not exists pot_members_user_idx on public.pot_members (user_id) where user_id is not null;
create index if not exists pot_members_guest_idx on public.pot_members (guest_hash) where guest_hash is not null;

-- 반응은 자리(pot_members)가 아니라 사람에 붙인다 — 나갔다 다시 들어와도 "싫어"는 한 번
create table if not exists public.pot_reactions (
  id bigint generated always as identity primary key,
  pot_id uuid not null references public.pots(id) on delete cascade,
  user_id uuid references public.users(id) on delete cascade,
  guest_hash text,
  game_id uuid not null references public.games(id) on delete cascade,
  kind text not null check (kind in ('played', 'dislike')),
  created_at timestamptz not null default now(),
  check ((user_id is null) <> (guest_hash is null))
);
create index if not exists pot_reactions_pot_idx on public.pot_reactions (pot_id);
create unique index if not exists pot_reactions_user_dislike on public.pot_reactions (pot_id, user_id) where kind = 'dislike';
create unique index if not exists pot_reactions_guest_dislike on public.pot_reactions (pot_id, guest_hash) where kind = 'dislike';
create unique index if not exists pot_reactions_user_game on public.pot_reactions (pot_id, user_id, game_id, kind);
create unique index if not exists pot_reactions_guest_game on public.pot_reactions (pot_id, guest_hash, game_id, kind);

-- 인원별로 지금 보여주는 게임 (새로고침해도 같은 게임)
create table if not exists public.pot_offers (
  pot_id uuid not null references public.pots(id) on delete cascade,
  n smallint not null check (n between 2 and 8),
  game_id uuid not null references public.games(id) on delete cascade,
  kind text not null check (kind in ('new', 'famous')),
  updated_at timestamptz not null default now(),
  primary key (pot_id, n)
);

create table if not exists public.pot_recaps (
  member_id uuid primary key references public.pot_members(id) on delete cascade,
  pot_id uuid not null references public.pots(id) on delete cascade,
  played boolean not null,
  mood text check (mood is null or mood in ('great', 'good', 'soso', 'bad')),
  comment text check (comment is null or char_length(comment) between 1 and 60),
  updated_at timestamptz not null default now()
);
create index if not exists pot_recaps_pot_idx on public.pot_recaps (pot_id);

-- 만들기·참가 횟수 제한용 임시 표 (기록 테이블 아님). 하루 지난 행은 pot_rate_hit이 지운다
create table if not exists public.pot_rate_hits (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  kind text not null check (kind in ('create', 'join')),
  created_at timestamptz not null default now()
);
create index if not exists pot_rate_hits_idx on public.pot_rate_hits (ip_hash, kind, created_at);
create index if not exists pot_rate_hits_created_idx on public.pot_rate_hits (created_at);

alter table public.pots enable row level security;
alter table public.pot_members enable row level security;
alter table public.pot_reactions enable row level security;
alter table public.pot_offers enable row level security;
alter table public.pot_recaps enable row level security;
alter table public.pot_rate_hits enable row level security;
revoke all on public.pots, public.pot_members, public.pot_reactions, public.pot_offers, public.pot_recaps, public.pot_rate_hits from anon, authenticated;
grant select, insert, update, delete on public.pots, public.pot_members, public.pot_reactions, public.pot_offers, public.pot_recaps, public.pot_rate_hits to service_role;

-- 한 팟에 최대 8명. 팟 행을 잠가서 동시에 들어와도 넘지 않는다
create or replace function public.pot_members_limit()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform 1 from public.pots where id = new.pot_id for update;
  if (select count(*) from public.pot_members where pot_id = new.pot_id) >= 8 then
    raise exception 'pot_full';
  end if;
  return new;
end;
$$;
drop trigger if exists pot_members_limit on public.pot_members;
create trigger pot_members_limit before insert on public.pot_members for each row execute function public.pot_members_limit();

-- 횟수 확인 + 기록을 한 번에. 한도 안이면 true
create or replace function public.pot_rate_hit(p_ip_hash text, p_kind text, p_limit integer)
returns boolean language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('pot_rate:' || p_ip_hash));
  delete from public.pot_rate_hits where created_at < now() - interval '24 hours';
  if (select count(*) from public.pot_rate_hits where ip_hash = p_ip_hash and kind = p_kind) >= p_limit then
    return false;
  end if;
  insert into public.pot_rate_hits (ip_hash, kind) values (p_ip_hash, p_kind);
  return true;
end;
$$;

-- 손님이 스팀으로 로그인하면 자기 자리·반응·만든 팟을 이어받는다.
-- 같은 팟에 로그인 자리가 이미 있으면 손님 자리를 합치고 지운다
create or replace function public.pot_claim_guest(p_user uuid, p_guest text)
returns void language plpgsql set search_path = '' as $$
begin
  update public.pots set creator_user_id = p_user, creator_guest_hash = null where creator_guest_hash = p_guest;

  update public.pot_recaps r set member_id = u.id
    from public.pot_members g
    join public.pot_members u on u.pot_id = g.pot_id and u.user_id = p_user
   where g.guest_hash = p_guest and r.member_id = g.id
     and not exists (select 1 from public.pot_recaps x where x.member_id = u.id);
  delete from public.pot_members g
   where g.guest_hash = p_guest
     and exists (select 1 from public.pot_members u where u.pot_id = g.pot_id and u.user_id = p_user);
  update public.pot_members set user_id = p_user, guest_hash = null, name = null where guest_hash = p_guest;

  delete from public.pot_reactions g
   where g.guest_hash = p_guest
     and exists (select 1 from public.pot_reactions u where u.pot_id = g.pot_id and u.user_id = p_user
                  and u.kind = g.kind and (g.kind = 'dislike' or u.game_id = g.game_id));
  update public.pot_reactions set user_id = p_user, guest_hash = null where guest_hash = p_guest;
end;
$$;

revoke all on function public.pot_members_limit() from public, anon, authenticated;
revoke all on function public.pot_rate_hit(text, text, integer) from public, anon, authenticated;
revoke all on function public.pot_claim_guest(uuid, text) from public, anon, authenticated;
grant execute on function public.pot_rate_hit(text, text, integer) to service_role;
grant execute on function public.pot_claim_guest(uuid, text) to service_role;

notify pgrst, 'reload schema';
