-- "우리 팟" 마지막 활동 시각 (손님만 있는 팟은 이 시각부터 1년 뒤 삭제)
-- Supabase SQL Editor에서 한 번 실행. 여러 번 실행해도 안전 (기존 데이터는 지우지 않음)
-- 활동 = 참가·상태 바꾸기·나가기·반응·"어제 했어?"·게임 정하기. 팟을 보기만 하는 것은 세지 않는다

alter table public.pots add column if not exists last_active_at timestamptz not null default now();
create index if not exists pots_last_active_idx on public.pots (last_active_at);

create or replace function public.pot_touch()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    -- 회원 탈퇴의 cascade로 지워지는 자리는 활동으로 세지 않는다 (users 행이 이미 없다)
    if old.user_id is null or exists (select 1 from public.users where id = old.user_id) then
      update public.pots set last_active_at = now() where id = old.pot_id;
    end if;
    return old;
  end if;
  update public.pots set last_active_at = now() where id = new.pot_id;
  return new;
end;
$$;

drop trigger if exists pot_members_touch on public.pot_members;
create trigger pot_members_touch after insert or update or delete on public.pot_members for each row execute function public.pot_touch();
drop trigger if exists pot_reactions_touch on public.pot_reactions;
create trigger pot_reactions_touch after insert on public.pot_reactions for each row execute function public.pot_touch();
drop trigger if exists pot_recaps_touch on public.pot_recaps;
create trigger pot_recaps_touch after insert or update on public.pot_recaps for each row execute function public.pot_touch();

create or replace function public.pot_touch_on_pick()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    new.last_active_at = now();
  end if;
  return new;
end;
$$;
drop trigger if exists pots_touch_on_pick on public.pots;
create trigger pots_touch_on_pick before update on public.pots for each row execute function public.pot_touch_on_pick();

revoke all on function public.pot_touch() from public, anon, authenticated;
revoke all on function public.pot_touch_on_pick() from public, anon, authenticated;

notify pgrst, 'reload schema';
