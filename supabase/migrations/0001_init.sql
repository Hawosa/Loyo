-- =====================================================================
-- 0001 · Les agences
-- Un compte = une agence. Cette table garde le nom de l'agence et son plan.
-- Elle est remplie automatiquement à l'inscription (déclencheur plus bas).
-- =====================================================================

create table public.agences (
  -- L'identifiant de l'agence est celui du compte Supabase.
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nom text not null check (char_length(nom) between 2 and 80),
  -- Le plan ne peut pas être changé par l'agence elle-même (voir les droits plus bas).
  plan text not null default 'gratuit' check (plan in ('gratuit', 'pro')),
  cree_le timestamptz not null default now()
);

alter table public.agences enable row level security;

-- Chaque agence ne voit et ne modifie que sa propre ligne.
create policy "agences : lire la sienne" on public.agences
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "agences : créer la sienne" on public.agences
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "agences : modifier la sienne" on public.agences
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Droits par colonne : l'agence peut écrire son nom, jamais son plan.
revoke all on public.agences from anon, authenticated;
grant select on public.agences to authenticated;
grant insert (user_id, nom) on public.agences to authenticated;
grant update (nom) on public.agences to authenticated;

-- À l'inscription, on crée la ligne de l'agence avec le nom saisi dans le formulaire.
create function public.creer_agence_a_l_inscription()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nom text := left(trim(coalesce(new.raw_user_meta_data ->> 'nom_agence', '')), 80);
begin
  if char_length(v_nom) < 2 then
    v_nom := 'Mon agence';
  end if;
  insert into public.agences (user_id, nom) values (new.id, v_nom)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke execute on function public.creer_agence_a_l_inscription() from public, anon, authenticated;

create trigger creer_agence_apres_inscription
  after insert on auth.users
  for each row execute function public.creer_agence_a_l_inscription();
