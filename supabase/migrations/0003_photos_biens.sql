-- 0003 · Photos des biens
-- Chaque agence peut ajouter jusqu'à 12 photos par bien.
--   · Les fichiers vont dans un espace de stockage PRIVÉ (« photos-biens ») :
--     aucune adresse publique ; l'application crée des liens temporaires (1 h).
--   · Chemin d'un fichier : <id du bien>/<id aléatoire>.<jpg|png|webp>
--     Le dossier est celui du BIEN (pas de l'utilisateur) : quand les agences
--     multi‑employés arriveront, seules les règles changeront, aucun fichier
--     ne devra être déplacé.
--   · Une photo « principale » par bien au plus : c'est la vignette de la liste.
-- Ajouts uniquement : aucune table existante n'est modifiée.

create table public.photos_biens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  bien_id uuid not null,
  chemin text not null unique
    check (chemin ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  principale boolean not null default false,
  cree_le timestamptz not null default now(),
  unique (id, user_id),
  -- Le fichier est rangé dans le dossier de son bien.
  check (split_part(chemin, '/', 1) = bien_id::text),
  -- Le bien doit appartenir à la même agence.
  foreign key (bien_id, user_id) references public.biens (id, user_id) on delete cascade
);

create index photos_biens_user_id_idx on public.photos_biens (user_id);
create index photos_biens_bien_idx on public.photos_biens (bien_id, user_id);
create unique index photos_biens_une_principale on public.photos_biens (bien_id) where principale;

alter table public.photos_biens enable row level security;
create policy photos_biens_select on public.photos_biens for select to authenticated
  using ((select auth.uid()) = user_id);
create policy photos_biens_insert on public.photos_biens for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy photos_biens_update on public.photos_biens for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy photos_biens_delete on public.photos_biens for delete to authenticated
  using ((select auth.uid()) = user_id);
revoke all on public.photos_biens from anon;

-- 12 photos au plus par bien (vérifié par la base, pas seulement par l'écran).
create function public.limiter_photos_bien()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.bien_id::text));
  if (select count(*) from public.photos_biens where bien_id = new.bien_id) >= 12 then
    raise exception 'Limite de 12 photos par bien atteinte' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger photos_biens_limite
  before insert on public.photos_biens
  for each row execute function public.limiter_photos_bien();

-- ─────────────────────────────────────────────────────────────
-- Espace de stockage privé : 5 Mo par fichier, JPEG / PNG / WebP seulement.
-- ─────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos-biens', 'photos-biens', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Une personne ne lit, n'ajoute et ne supprime que les fichiers rangés
-- dans le dossier d'un bien qui lui appartient. Pas de modification :
-- une photo se remplace en la supprimant puis en en ajoutant une autre.
create policy photos_biens_fichiers_select on storage.objects for select to authenticated
  using (
    bucket_id = 'photos-biens'
    and exists (
      select 1 from public.biens b
      where b.id::text = (storage.foldername(name))[1]
        and b.user_id = (select auth.uid())
    )
  );

create policy photos_biens_fichiers_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos-biens'
    and exists (
      select 1 from public.biens b
      where b.id::text = (storage.foldername(name))[1]
        and b.user_id = (select auth.uid())
    )
  );

create policy photos_biens_fichiers_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'photos-biens'
    and exists (
      select 1 from public.biens b
      where b.id::text = (storage.foldername(name))[1]
        and b.user_id = (select auth.uid())
    )
  );
