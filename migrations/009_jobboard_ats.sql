-- Jobboard and ATS. Unvalidated third-party activities remain disabled.
alter table digitalio.jobs add column job_field text not null default '',
 add column technologies text not null default '',
 add column submitted_by uuid references digitalio.profiles(id) on delete set null;
alter table digitalio.applications add column message text;
create unique index digitalio_application_unique_job on digitalio.applications(candidate_id,job_id) where job_id is not null;
create unique index digitalio_application_unique_spontaneous on digitalio.applications(candidate_id) where job_id is null;
create index digitalio_applications_job_status on digitalio.applications(job_id,status,created_at desc);
create index digitalio_jobs_company on digitalio.jobs(company_id);

create function digitalio.job_publication_allowed(j digitalio.jobs) returns boolean language sql stable set search_path='' as $$
 select (j.company_id is null or (digitalio.flag('recrutement_it') and exists(select 1 from digitalio.companies c where c.id=j.company_id and c.approval_status='approved')))
 and case when j.contract_type in ('CDI','CDD','Stage') then true
          when j.contract_type in ('Indépendant','Mission IT') then digitalio.flag('staffing_it')
          when j.contract_type='Portage salarial' then digitalio.flag('portage_salarial')
          else false end
$$;
create function digitalio.job_is_public(j digitalio.jobs) returns boolean language sql stable set search_path='' as $$
 select j.status='published' and j.verified and j.published_at<=now() and j.expires_at>now() and digitalio.job_publication_allowed(j)
$$;
revoke all on function digitalio.job_publication_allowed(digitalio.jobs),digitalio.job_is_public(digitalio.jobs) from public,anon,authenticated;
-- Explicit public projection only: no IDs, owner information, private company contacts or applications.
create function digitalio.public_jobs() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(x) order by x.published desc,x.slug),'[]'::jsonb) from (
 select j.slug,j.ref,j.title,j.description,coalesce(j.missions,'') as missions,coalesce(j.skills,'') as skills,
 coalesce(j.training,'') as training,coalesce(j.city,'') as city,coalesce(j.contract_type,'') as contract,
 coalesce(j.work_mode,'') as mode,coalesce(j.experience,'') as experience,coalesce(j.technologies,'') as tech,
 j.job_field as field,coalesce(j.salary,'') as salary,coalesce(c.name,'Digitalio') as company,
 j.published_at as published,j.expires_at as expires,true as verified,false as demo
 from digitalio.jobs j left join digitalio.companies c on c.id=j.company_id
 where digitalio.job_is_public(j) order by j.published_at desc,j.slug limit 200
 ) x
$$;
revoke all on function digitalio.public_jobs() from public,anon,authenticated;
grant execute on function digitalio.public_jobs() to anon,authenticated;
create function public.digitalio_public_jobs() returns jsonb language sql stable security invoker set search_path='' as $$select digitalio.public_jobs()$$;
revoke all on function public.digitalio_public_jobs() from public,anon,authenticated;
grant execute on function public.digitalio_public_jobs() to anon,authenticated;

create function digitalio.job_dispatch(op text,payload jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=digitalio.session_uid(); p digitalio.profiles%rowtype; j digitalio.jobs%rowtype;
 cid uuid; tenant uuid; aid uuid; jid uuid; docid uuid; target uuid; st text; titlev text; descv text;
 contractv text; modev text; expiresv timestamptz; msg text; existing uuid; rh boolean; admin boolean; is_company boolean;
begin
 if uid is null or payload is null or jsonb_typeof(payload)<>'object' or length(payload::text)>26000 then raise exception 'request refused' using errcode='42501';end if;
 select * into p from digitalio.profiles where id=uid;
 if p.id is null or p.disabled then raise exception 'profile required' using errcode='42501';end if;
 rh:=digitalio.has_staff(uid,array['super_admin','rh']);
 admin:=digitalio.has_staff(uid,array['super_admin']);
 is_company:=p.portal_kind='company' and digitalio.flag('company_accounts');
 if is_company then select company_id into tenant from digitalio.company_memberships where profile_id=uid and status='active' order by created_at limit 1;end if;
 if op='candidate_jobs' and p.portal_kind in ('candidate','consultant') and digitalio.flag('candidate_accounts') then
   return digitalio.public_jobs();
 end if;
 if op='job_apply' and p.portal_kind in ('candidate','consultant') and digitalio.flag('candidate_accounts') and digitalio.flag('real_collection') then
   select id into cid from digitalio.candidates where profile_id=uid for update;
   if cid is null then raise exception 'profile required' using errcode='42501';end if;
   if payload->>'consent' is distinct from 'true' then raise exception 'confirmation required' using errcode='22023';end if;
   msg:=btrim(coalesce(payload->>'message',''));
   if length(msg)>2000 then raise exception 'message too long' using errcode='22023';end if;
   if coalesce(payload->>'slug','')<>'' then
     select * into j from digitalio.jobs where slug=payload->>'slug' for share;
     if not found or not digitalio.job_is_public(j) then raise exception 'offer closed' using errcode='42501';end if;
     jid:=j.id;
   end if;
   select id into existing from digitalio.applications where candidate_id=cid and job_id is not distinct from jid;
   if existing is not null then return jsonb_build_object('id',existing,'created',false);end if;
   if (select count(*) from digitalio.applications where candidate_id=cid and created_at>now()-interval '24 hours')>=20 then raise exception 'daily application limit' using errcode='22023';end if;
   if coalesce(payload->>'document_id','')<>'' then
     docid:=(payload->>'document_id')::uuid;
     if not exists(select 1 from digitalio.candidate_documents where id=docid and candidate_id=cid and scan_status='clean' and uploaded_at is not null) then raise exception 'document unavailable' using errcode='42501';end if;
   end if;
   insert into digitalio.applications(candidate_id,job_id,document_id,message) values(cid,jid,docid,nullif(msg,'')) returning id into aid;
   insert into digitalio.notifications(audience,message) values('rh','Une nouvelle candidature est à traiter.');
   insert into digitalio.notifications(recipient_id,message) values(uid,'Votre candidature a été enregistrée.');
   insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'application_created','application',aid);
   return jsonb_build_object('id',aid,'created',true);
 end if;
 if op='company_jobs' and is_company and tenant is not null then
   return jsonb_build_object('can_propose',digitalio.flag('real_collection') and digitalio.flag('recrutement_it') and digitalio.company_is_approved(uid,tenant),
    'jobs',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,ref,slug,title,case when status='published' and expires_at<=now() then 'expired' else status end as status,created_at from digitalio.jobs where company_id=tenant order by created_at desc limit 100)x),'[]'::jsonb));
 end if;
 if op in ('job_save','company_propose') then
   if not digitalio.flag('real_collection') then raise exception 'collection disabled' using errcode='42501';end if;
   if op='job_save' and not rh then raise exception 'RH required' using errcode='42501';end if;
   if op='company_propose' and (not is_company or tenant is null or not digitalio.flag('recrutement_it') or not digitalio.company_is_approved(uid,tenant)) then raise exception 'approval required' using errcode='42501';end if;
   if coalesce(payload->>'id','')<>'' then
     if op<>'job_save' then raise exception 'editing forbidden' using errcode='42501';end if;
     jid:=(payload->>'id')::uuid;
     select * into j from digitalio.jobs where id=jid for update;
     if not found then raise exception 'offer unavailable' using errcode='22023';end if;
   end if;
   titlev:=btrim(coalesce(payload->>'title',''));descv:=btrim(coalesce(payload->>'description',''));contractv:=payload->>'contract';modev:=payload->>'mode';
   if length(titlev) not between 3 and 150 or length(descv) not between 20 and 4000
      or length(btrim(coalesce(payload->>'city',''))) not between 2 and 100
      or length(btrim(coalesce(payload->>'field',''))) not between 2 and 100
      or length(btrim(coalesce(payload->>'experience',''))) not between 1 and 150
      or length(btrim(coalesce(payload->>'missions',''))) not between 10 and 4000
      or length(btrim(coalesce(payload->>'skills',''))) not between 2 and 3000
      or length(coalesce(payload->>'tech',''))>500 or length(coalesce(payload->>'training',''))>1000 or length(coalesce(payload->>'salary',''))>150
      or contractv is null or contractv not in ('CDI','CDD','Stage','Indépendant','Mission IT','Portage salarial')
      or modev is null or modev not in ('Présentiel','Hybride','Télétravail')
      or coalesce(payload->>'expires','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'invalid job fields' using errcode='22023';end if;
   expiresv:=((payload->>'expires')::date+1)::timestamp at time zone 'Africa/Casablanca';
   if expiresv<=now() or expiresv>now()+interval '367 days' then raise exception 'invalid expiry' using errcode='22023';end if;
   if jid is null then
     jid:=gen_random_uuid();
     insert into digitalio.jobs(id,ref,slug,title,company_id,description,missions,skills,training,city,contract_type,work_mode,salary,experience,job_field,technologies,expires_at,status,submitted_by)
     values(jid,'DIO-'||upper(left(replace(jid::text,'-',''),12)),trim(both '-' from regexp_replace(translate(lower(left(titlev,80)),'àâäéèêëïîôöùûüç','aaaeeeeiioouuuc'),'[^a-z0-9]+','-','g'))||'-'||left(jid::text,8),titlev,
      case when op='company_propose' then tenant else null end,descv,payload->>'missions',payload->>'skills',nullif(payload->>'training',''),payload->>'city',contractv,modev,nullif(payload->>'salary',''),payload->>'experience',payload->>'field',coalesce(payload->>'tech',''),expiresv,
      case when op='company_propose' then 'pending' else 'draft' end,uid);
   else
     -- Changing an offer invalidates previous verification. Admin must explicitly publish again.
     update digitalio.jobs set title=titlev,description=descv,missions=payload->>'missions',skills=payload->>'skills',training=nullif(payload->>'training',''),city=payload->>'city',
       contract_type=contractv,work_mode=modev,salary=nullif(payload->>'salary',''),experience=payload->>'experience',job_field=payload->>'field',technologies=coalesce(payload->>'tech',''),
       expires_at=expiresv,status='draft',verified=false,published_at=null where id=jid;
   end if;
   if op='company_propose' then insert into digitalio.notifications(audience,message) values('rh','Une proposition d’offre attend votre validation.');end if;
   insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'job_saved','job',jid);
   return jsonb_build_object('id',jid,'created',true);
 end if;
 if op='job_status' and rh then
   jid:=(payload->>'id')::uuid;st:=payload->>'status';
   if st is null or st not in ('draft','pending','published','suspended','filled','archived') then raise exception 'invalid status' using errcode='22023';end if;
   -- Serialize publication so the bounded public list cannot silently omit new active jobs.
   if st='published' then perform pg_advisory_xact_lock(90817234);end if;
   select * into j from digitalio.jobs where id=jid for update;
   if not found then raise exception 'offer unavailable' using errcode='22023';end if;
   if st='published' then
     if payload->>'confirmed' is distinct from 'true' or j.expires_at<=now() or j.expires_at is null or not digitalio.job_publication_allowed(j)
       or length(coalesce(j.description,''))<20 or length(coalesce(j.city,''))<2 or length(coalesce(j.skills,''))<2 or length(coalesce(j.missions,''))<10 or length(coalesce(j.job_field,''))<2
       or (select count(*) from digitalio.jobs z where z.id<>jid and digitalio.job_is_public(z))>=200 then raise exception 'publication prerequisites missing' using errcode='42501';end if;
     update digitalio.jobs set status='published',verified=true,published_at=now() where id=jid;
   else
     update digitalio.jobs set status=st,verified=false where id=jid;
   end if;
   if j.company_id is not null then insert into digitalio.notifications(recipient_id,message)
     select profile_id,'Le statut d’une de vos propositions d’offre a été mis à jour.' from digitalio.company_memberships where company_id=j.company_id and status='active';end if;
   insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'job_'||st,'job',jid);
   return jsonb_build_object('ok',true);
 end if;
 if op='ats_home' and rh then
   return jsonb_build_object(
     'jobs',coalesce((select jsonb_agg(to_jsonb(x)) from (select j.id,j.ref,j.slug,j.title,j.description,j.missions,j.skills,j.training,j.city,j.contract_type as contract,j.work_mode as mode,j.salary,j.experience,j.job_field as field,j.technologies as tech,
     to_char((j.expires_at at time zone 'Africa/Casablanca')::date-1,'YYYY-MM-DD') as expires,
     case when j.status='published' and j.expires_at<=now() then 'expired' when j.status='published' and not digitalio.job_is_public(j) then 'suspended' else j.status end as status,
     coalesce(c.name,'Digitalio') as company,j.company_id,j.created_at,(select count(*) from digitalio.applications a where a.job_id=j.id) as applications
     from digitalio.jobs j left join digitalio.companies c on c.id=j.company_id order by j.created_at desc limit 200)x),'[]'::jsonb),
     'applications',coalesce((select jsonb_agg(to_jsonb(x)) from (select a.id,a.candidate_id,a.status,a.created_at,a.message,coalesce(j.title,'Candidature spontanée') as title,j.slug,
     c.first_name,c.last_name,c.email,c.phone,c.profession,c.city,c.contract_preference,c.availability,coalesce((select jsonb_agg(name order by name) from digitalio.candidate_skills where candidate_id=c.id),'[]'::jsonb) as skills,
     d.original_name as cv_name,d.scan_status as cv_status from digitalio.applications a join digitalio.candidates c on c.id=a.candidate_id left join digitalio.jobs j on j.id=a.job_id left join digitalio.candidate_documents d on d.id=a.document_id and d.candidate_id=c.id order by a.created_at desc limit 200)x),'[]'::jsonb),
     'documents',coalesce((select jsonb_agg(to_jsonb(x)) from (select d.id,d.original_name,d.scan_status,d.byte_size,d.created_at,d.uploaded_at,c.first_name,c.last_name,c.profession,c.city from digitalio.candidate_documents d join digitalio.candidates c on c.id=d.candidate_id where d.uploaded_at is not null order by d.created_at desc limit 200)x),'[]'::jsonb),
     'counts',jsonb_build_object('active_jobs',(select count(*) from digitalio.jobs z where digitalio.job_is_public(z)),'applications',(select count(*) from digitalio.applications),'new_applications',(select count(*) from digitalio.applications where status='new'),'documents',(select count(*) from digitalio.candidate_documents where uploaded_at is not null)));
 end if;
 if op='application_status' and rh then
   aid:=(payload->>'id')::uuid;st:=payload->>'status';
   if st is null or st not in ('new','review','shortlisted','interview','technical','qualified','hold','closed','rejected','archived') then raise exception 'invalid status' using errcode='22023';end if;
   update digitalio.applications set status=st where id=aid returning candidate_id into cid;
   if not found then raise exception 'application unavailable' using errcode='22023';end if;
   insert into digitalio.notifications(recipient_id,message) select profile_id,'Votre candidature a été mise à jour.' from digitalio.candidates where id=cid and profile_id is not null;
   insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'application_'||st,'application',aid);
   return jsonb_build_object('ok',true);
 end if;
 if op in ('candidate_notes','candidate_note') and rh then
   cid:=(payload->>'id')::uuid;
   if not exists(select 1 from digitalio.candidates where id=cid) then raise exception 'candidate unavailable' using errcode='22023';end if;
   if op='candidate_note' then
     msg:=btrim(coalesce(payload->>'body',''));if length(msg) not between 1 and 3000 then raise exception 'invalid note' using errcode='22023';end if;
     insert into digitalio.notes(author_id,candidate_id,body) values(uid,cid,msg);
     insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'candidate_note','candidate',cid);
   end if;
   return coalesce((select jsonb_agg(to_jsonb(x)) from (select n.id,n.body,n.created_at,coalesce(p.display_name,p.email) as author from digitalio.notes n left join digitalio.profiles p on p.id=n.author_id where n.candidate_id=cid order by n.created_at desc limit 100)x),'[]'::jsonb);
 end if;
 raise exception 'access denied' using errcode='42501';
end$$;
revoke all on function digitalio.job_dispatch(text,jsonb) from public,anon,authenticated;
grant execute on function digitalio.job_dispatch(text,jsonb) to authenticated;
create function public.digitalio_job_portal(op text,payload jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$select digitalio.job_dispatch(op,payload)$$;
revoke all on function public.digitalio_job_portal(text,jsonb) from public,anon,authenticated;
grant execute on function public.digitalio_job_portal(text,jsonb) to authenticated;
