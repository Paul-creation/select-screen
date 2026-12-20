alter table public.curator_posts alter column game_id drop not null;
alter table public.curator_posts drop constraint if exists curator_posts_post_type_check;
alter table public.curator_posts add constraint curator_posts_post_type_check check (post_type in ('single', 'collection', 'news'));
alter table public.curator_posts add constraint curator_posts_news_no_game check ((post_type = 'news') = (game_id is null));
create unique index if not exists curator_posts_nogame_uq on public.curator_posts (curator_id, post_url) where game_id is null;
notify pgrst, 'reload schema';
