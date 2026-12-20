alter table public.curators add column if not exists show_news boolean not null default false;
notify pgrst, 'reload schema';
