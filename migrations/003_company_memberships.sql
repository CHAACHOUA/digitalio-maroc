-- Préparation des comptes entreprise et de l'intégrité des candidatures.
-- Aucun privilège API n'est accordé. L'accès reste fermé par défaut.
create table digitalio.company_memberships (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references digitalio.companies(id) on delete cascade,
 profile_id uuid not null references digitalio.profiles(id) on delete cascade,
 membership_role text not null default 'member' check (membership_role in ('owner','member')),
 status text not null default 'pending' check (status in ('pending','active','revoked')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(company_id,profile_id)
);
alter table digitalio.company_memberships enable row level security;
revoke all on digitalio.company_memberships from public, anon, authenticated;
create trigger touch_updated_at before update on digitalio.company_memberships
 for each row execute function digitalio.touch_updated_at();
create index company_memberships_profile_idx on digitalio.company_memberships(profile_id);
alter table digitalio.candidate_documents add constraint candidate_document_owner_pair unique (id,candidate_id);
alter table digitalio.applications add constraint application_document_owner
 foreign key (document_id,candidate_id) references digitalio.candidate_documents(id,candidate_id);
insert into digitalio.feature_flags(key,enabled) values ('company_accounts',false)
 on conflict (key) do nothing;
