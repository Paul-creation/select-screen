alter table public.curator_posts add column if not exists position int;
alter table public.curator_posts add column if not exists collection_intro text;
alter table public.curator_posts add column if not exists item_note text;
update public.curator_posts p set position = r.n from (select id, row_number() over (partition by curator_id, post_url order by id) as n from public.curator_posts) r where p.id = r.id and p.position is null;
notify pgrst, 'reload schema';
