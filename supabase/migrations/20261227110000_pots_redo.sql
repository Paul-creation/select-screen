-- "다시 고르기"로 무른 게임을 'redo' 반응으로 남긴다 ('해봤어'와 섞이지 않게)
alter table public.pot_reactions drop constraint pot_reactions_kind_check, add constraint pot_reactions_kind_check check (kind in ('played','dislike','redo'));
