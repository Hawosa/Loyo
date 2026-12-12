-- 0001 · Socle : le profil de l'agence
-- Un compte = une agence. Le profil garde le nom de l'agence et son plan.

create table public.profils (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  nom_agence text check (nom_agence is null or char_length(nom_agence) between 2 and 120),
  plan text not null default 'gratuit' check (plan in ('gratuit', 'pro')),
  cree_le timestamptz not null default now()
);

alter table public.profils enable row level security;

create policy "profils_select" on public.profils for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "profils_insert" on public.profils for insert to authenticated
  with check ((select auth.uid()) = user_id and plan = 'gratuit');
create policy "profils_update" on public.profils for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "profils_delete" on public.profils for delete to authenticated
  using ((select auth.uid()) = user_id);

-- L'agence peut changer son nom, jamais son plan (le plan change côté serveur, après paiement).
revoke all on public.profils from anon;
revoke update on public.profils from authenticated;
grant update (nom_agence) on public.profils to authenticated;

-- À l'inscription, on crée le profil avec le nom d'agence saisi.
create or replace function public.creer_profil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profils (user_id, nom_agence)
  values (
    new.id,
    case
      when char_length(trim(coalesce(new.raw_user_meta_data ->> 'nom_agence', ''))) >= 2
        then left(trim(new.raw_user_meta_data ->> 'nom_agence'), 120)
    end
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke execute on function public.creer_profil() from public, anon, authenticated;

create trigger a_l_inscription
  after insert on auth.users
  for each row execute function public.creer_profil();
