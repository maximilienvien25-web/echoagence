-- Demandes de rappel envoyées par le formulaire « Réserver un appel » du site echo.
-- Le site (clé publique « anon ») peut seulement AJOUTER une demande : il ne peut ni les lire, ni les modifier.
-- Les demandes se lisent dans le tableau de bord Supabase (Table Editor → demandes).
create table if not exists public.demandes (
  id bigint generated always as identity primary key,
  cree_le timestamptz not null default now(),
  prenom text not null check (char_length(prenom) between 1 and 80),
  telephone text not null check (char_length(telephone) between 10 and 30),
  commerce text not null check (char_length(commerce) between 1 and 120)
);

alter table public.demandes enable row level security;

drop policy if exists "le site ajoute une demande" on public.demandes;
create policy "le site ajoute une demande"
  on public.demandes for insert
  to anon
  with check (true);
