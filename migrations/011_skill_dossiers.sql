begin;

create table digitalio.skill_dossiers (
  ref uuid primary key default gen_random_uuid(),
  candidate_id uuid not null unique references digitalio.candidates(id) on delete cascade,
  submission jsonb not null,
  published_content jsonb,
  sharing_allowed boolean not null,
  status text not null check (status in ('draft','pending','published','withdrawn')),
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  check ((status = 'published') = (published_content is not null)),
  check (status not in ('pending','published') or sharing_allowed)
);
alter table digitalio.skill_dossiers enable row level security;
revoke all on digitalio.skill_dossiers from public, anon, authenticated;
create trigger touch_updated_at before update on digitalio.skill_dossiers
  for each row execute function digitalio.touch_updated_at();
create index skill_dossiers_catalogue on digitalio.skill_dossiers (updated_at desc, ref)
  where status = 'published' and sharing_allowed;

-- Rebuild the document from its permitted fields at submission and review.
create function digitalio.skill_dossier_content(payload jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
  spec record;
  field_value text;
  result jsonb := '{}'::jsonb;
begin
  if jsonb_typeof(payload) is distinct from 'object' then
    raise exception 'invalid dossier' using errcode = '22023';
  end if;
  for spec in
    select * from (values
      ('title',100,true), ('domain',80,true), ('experience',2,true),
      ('availability',40,true), ('summary',700,true), ('skills',600,true),
      ('tools',500,false), ('missions',1600,true), ('education',600,false), ('languages',300,false)
    ) v(field_name, max_length, required)
  loop
    if payload ? spec.field_name and jsonb_typeof(payload->spec.field_name) <> 'string' then
      raise exception 'invalid dossier field' using errcode = '22023';
    end if;
    field_value := regexp_replace(coalesce(payload->>spec.field_name,''), '^[[:space:]]+|[[:space:]]+$', '', 'g');
    if length(field_value) > spec.max_length or (spec.required and field_value = '') then
      raise exception 'invalid dossier field' using errcode = '22023';
    end if;
    result := result || jsonb_build_object(spec.field_name, field_value);
  end loop;
  if result->>'experience' !~ '^(0|[1-5]?[0-9]|60)$'
     or result->>'availability' not in ('Immédiate','Sous 1 mois','Sous 2 mois','À convenir')
     or result->>'domain' not in ('Data et intelligence artificielle','Développement logiciel',
       'Infrastructure et cybersécurité','Gestion de projet et produit','Marketing et communication',
       'Design et création','Autre') then
    raise exception 'invalid dossier field' using errcode = '22023';
  end if;
  return result;
end $$;
revoke all on function digitalio.skill_dossier_content(jsonb) from public, anon, authenticated;

create function digitalio.skill_dossier_dispatch(op text, payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := digitalio.session_uid();
  profile_kind text;
  cid uuid;
  dossier digitalio.skill_dossiers%rowtype;
  content jsonb;
  candidate_name text;
  sharing boolean;
  version_number integer;
  catalogue_offset integer;
  query text;
  result jsonb;
  change_action text;
begin
  select p.portal_kind into profile_kind from digitalio.profiles p where p.id = uid and not p.disabled;
  if profile_kind is null or jsonb_typeof(payload) is distinct from 'object'
    or length(payload::text) > 16000 then
    raise exception 'access denied' using errcode = '42501';
  end if;

  if op in ('dossier_candidate_home','dossier_candidate_save','dossier_candidate_withdraw') then
    if profile_kind not in ('candidate','consultant') or not digitalio.flag('candidate_accounts') then
      raise exception 'access denied' using errcode = '42501';
    end if;
    select id into cid from digitalio.candidates where profile_id = uid;
    if cid is null then raise exception 'candidate required' using errcode = '42501'; end if;

    if op = 'dossier_candidate_home' then
      select jsonb_build_object('ref',ref,'submission',submission,'published_content',published_content,
        'sharing_allowed',sharing_allowed,'status',status,'revision',revision)
      into result from digitalio.skill_dossiers where candidate_id = cid;
      return result;
    end if;
    -- Allow withdrawal even if collection has since been paused.
    if op = 'dossier_candidate_save' and not digitalio.flag('real_collection') then
      raise exception 'collection closed' using errcode = '42501';
    end if;

    -- Serialize candidate saves with each other, including the first submission.
    perform 1 from digitalio.candidates where id = cid for update;
    select * into dossier from digitalio.skill_dossiers where candidate_id = cid for update;
    if op = 'dossier_candidate_save' then
      if jsonb_typeof(payload->'sharing_allowed') is distinct from 'boolean' then
        raise exception 'sharing choice required' using errcode = '22023';
      end if;
      content := digitalio.skill_dossier_content(payload->'content');
      sharing := (payload->>'sharing_allowed')::boolean;
    else
      if dossier.ref is null then raise exception 'dossier unavailable' using errcode = '42501'; end if;
      sharing := false;
    end if;
  elsif op in ('dossier_catalogue','dossier_company_view') then
    if profile_kind <> 'company' or not digitalio.flag('company_accounts')
      or not digitalio.flag('candidate_accounts') or not digitalio.flag('real_collection')
      or not exists(select 1 from digitalio.company_memberships m
        where m.profile_id = uid and m.status = 'active' and digitalio.company_is_approved(uid, m.company_id)) then
      raise exception 'approved company required' using errcode = '42501';
    end if;

    if op = 'dossier_company_view' then
      select jsonb_build_object('ref',d.ref,'content',d.published_content) into result
      from digitalio.skill_dossiers d join digitalio.candidates c on c.id = d.candidate_id
      join digitalio.profiles p on p.id = c.profile_id
      where d.ref = (payload->>'ref')::uuid and d.status = 'published' and d.sharing_allowed
        and not p.disabled and c.status not in ('closed','archived');
      if result is null then raise exception 'dossier unavailable' using errcode = '42501'; end if;
      return result;
    end if;

    query := lower(btrim(coalesce(payload->>'query','')));
    catalogue_offset := coalesce((payload->>'offset')::integer,0);
    if length(query) > 100 or catalogue_offset < 0 then
      raise exception 'invalid search' using errcode = '22023';
    end if;
    select coalesce(jsonb_agg(jsonb_build_object('ref',x.ref,'title',x.content->>'title',
      'domain',x.content->>'domain','availability',x.content->>'availability')
      order by x.updated_at desc,x.ref),'[]'::jsonb) into result
    from (
      select d.ref, d.updated_at, d.published_content as content from digitalio.skill_dossiers d
      join digitalio.candidates c on c.id = d.candidate_id
      join digitalio.profiles p on p.id = c.profile_id
      where d.status = 'published' and d.sharing_allowed and not p.disabled and c.status not in ('closed','archived')
        and (query = '' or strpos(lower(concat_ws(' ',d.published_content->>'title',
          d.published_content->>'domain',d.published_content->>'skills',d.published_content->>'tools')),query) > 0)
      order by d.updated_at desc,d.ref limit 31 offset catalogue_offset
    ) x;
    return result;
  elsif op in ('dossier_admin_list','dossier_admin_view','dossier_admin_publish','dossier_admin_withdraw') then
    if profile_kind <> 'staff' or not digitalio.has_staff(uid,array['super_admin','rh']) then
      raise exception 'staff with MFA required' using errcode = '42501';
    end if;
    if op = 'dossier_admin_list' then
      catalogue_offset := coalesce((payload->>'offset')::integer,0);
      if catalogue_offset < 0 then raise exception 'invalid page' using errcode = '22023'; end if;
      select coalesce(jsonb_agg(to_jsonb(x) order by (x.status = 'pending') desc, x.updated_at desc, x.ref),'[]'::jsonb)
      into result from (
        select d.ref, d.status, d.updated_at, c.first_name, c.last_name, d.submission->>'title' as title
        from digitalio.skill_dossiers d join digitalio.candidates c on c.id = d.candidate_id
        order by (d.status = 'pending') desc, d.updated_at desc, d.ref limit 31 offset catalogue_offset
      ) x;
      return result;
    end if;

    if op = 'dossier_admin_view' then
      select jsonb_build_object('ref',d.ref,'status',d.status,'submission',d.submission,
        'published_content',d.published_content,'sharing_allowed',d.sharing_allowed,'revision',d.revision,
        'candidate_name',concat_ws(' ',c.first_name,c.last_name))
      into result from digitalio.skill_dossiers d join digitalio.candidates c on c.id = d.candidate_id
      where d.ref = (payload->>'ref')::uuid;
      if result is null then raise exception 'dossier unavailable' using errcode = '42501'; end if;
      return result;
    end if;
    select * into dossier from digitalio.skill_dossiers where ref = (payload->>'ref')::uuid for update;
    if dossier.ref is null then raise exception 'dossier unavailable' using errcode = '42501'; end if;
    cid := dossier.candidate_id;
    if op = 'dossier_admin_publish' then
      if not dossier.sharing_allowed or payload->'reviewed' is distinct from 'true'::jsonb
        or not digitalio.flag('real_collection') or not exists (
          select 1 from digitalio.candidates c join digitalio.profiles p on p.id = c.profile_id
          where c.id = cid and not p.disabled and c.status not in ('closed','archived')
        ) then
        raise exception 'publication not permitted' using errcode = '42501';
      end if;
      content := digitalio.skill_dossier_content(payload->'content');
      select lower(concat_ws(' ',first_name,last_name)) into candidate_name from digitalio.candidates where id = cid;
      if exists (select 1 from jsonb_each_text(content) f where
        f.value ~* '[@]|https?://|www\.|linkedin\.com|github\.com|([0-9][[:space:].()+-]*){9,}'
        or (length(candidate_name) >= 3 and strpos(lower(f.value),candidate_name) > 0)) then
        raise exception 'identifying content' using errcode = 'PT422';
      end if;
    end if;
  else
    raise exception 'unknown operation' using errcode = '22023';
  end if;

  version_number := (payload->>'revision')::integer;
  if version_number is distinct from coalesce(dossier.revision,0) then
    raise exception 'dossier has changed' using errcode = 'PT409';
  end if;

  if op = 'dossier_candidate_save' then
    insert into digitalio.skill_dossiers as d (candidate_id,submission,sharing_allowed,status)
    values (cid,content,sharing,case when sharing then 'pending' else 'draft' end)
    on conflict (candidate_id) do update set submission = excluded.submission, status = excluded.status,
      sharing_allowed = excluded.sharing_allowed, published_content = null, revision = d.revision + 1
    returning * into dossier;
    if sharing then
      insert into digitalio.notifications(audience,message)
      values ('rh','Un dossier de compétences est à relire avant sa mise à disposition.');
    end if;
    change_action := 'skill_dossier_saved';
  elsif op = 'dossier_admin_publish' then
    update digitalio.skill_dossiers set published_content = content, status = 'published', revision = revision + 1
    where ref = dossier.ref;
    insert into digitalio.notifications(recipient_id,message)
    select profile_id,'Votre dossier de compétences a été validé par Digitalio.'
    from digitalio.candidates where id = cid and profile_id is not null;
    change_action := 'skill_dossier_published';
  else
    update digitalio.skill_dossiers set published_content = null, status = 'withdrawn', revision = revision + 1,
      sharing_allowed = case when op = 'dossier_candidate_withdraw' then false else sharing_allowed end
    where ref = dossier.ref;
    change_action := 'skill_dossier_withdrawn';
  end if;
  insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id)
  values (uid,change_action,'skill_dossier',dossier.ref);
  return jsonb_build_object('ok',true);
end $$;
revoke all on function digitalio.skill_dossier_dispatch(text,jsonb) from public, anon, authenticated;
grant execute on function digitalio.skill_dossier_dispatch(text,jsonb) to authenticated;

create function public.digitalio_skill_dossier(op text,payload jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path = '' as $$
  select digitalio.skill_dossier_dispatch(op,payload)
$$;
revoke all on function public.digitalio_skill_dossier(text,jsonb) from public, anon, authenticated;
grant execute on function public.digitalio_skill_dossier(text,jsonb) to authenticated;

commit;
