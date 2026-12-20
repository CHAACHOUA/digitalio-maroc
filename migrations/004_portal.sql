-- Digitalio: portail privé, accès à privilèges minimaux et ouverture progressive.
create table digitalio.portal_invites (
 email text primary key check(email=lower(email)),
 role_name text not null check(role_name in ('super_admin','rh','commercial','editor')),
 accepted_by uuid references digitalio.profiles(id),
 revoked boolean not null default false,
 created_at timestamptz not null default now()
);
create table digitalio.notifications (
 id uuid primary key default gen_random_uuid(),
 recipient_id uuid references digitalio.profiles(id) on delete cascade,
 audience text check(audience in ('rh','commercial','super_admin')),
 message text not null,
 created_at timestamptz not null default now(),
 check ((recipient_id is not null)::int+(audience is not null)::int=1)
);
create table digitalio.notification_reads (
 notification_id uuid references digitalio.notifications(id) on delete cascade,
 profile_id uuid references digitalio.profiles(id) on delete cascade,
 read_at timestamptz not null default now(),
 primary key(notification_id,profile_id)
);
alter table digitalio.profiles add column portal_kind text check(portal_kind in ('candidate','consultant','company','staff'));
alter table digitalio.candidates add column search_summary text;
alter table digitalio.candidates add column status text not null default 'new';
alter table digitalio.portal_invites enable row level security;
alter table digitalio.notifications enable row level security;
alter table digitalio.notification_reads enable row level security;
revoke all on digitalio.portal_invites,digitalio.notifications,digitalio.notification_reads from public,anon,authenticated;
insert into digitalio.feature_flags(key,enabled) values ('admin_accounts',true),('cv_upload',false)
on conflict (key) do nothing;
-- An invitation only takes effect for a verified mailbox and cannot be self-assigned.
insert into digitalio.portal_invites(email,role_name) values ('contact@digitalio.fr','super_admin')
on conflict (email) do nothing;

create function digitalio.flag(k text) returns boolean language sql stable set search_path='' as $$
 select coalesce((select enabled from digitalio.feature_flags where key=k),false)
$$;
create function digitalio.session_uid() returns uuid language sql stable security definer set search_path='' as $$
 select u.id from auth.users u join auth.sessions s on s.user_id=u.id
 where u.id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
 and u.email_confirmed_at is not null
 and coalesce(u.is_anonymous,false)=false
 and (u.banned_until is null or u.banned_until<now())
 and (s.not_after is null or s.not_after>now())
$$;
create function digitalio.has_staff(uid uuid, allowed text[]) returns boolean language sql stable set search_path='' as $$
 select digitalio.flag('admin_accounts') and auth.jwt()->>'aal'='aal2'
 and exists(select 1 from digitalio.user_roles ur join digitalio.roles r on r.id=ur.role_id
 join digitalio.profiles p on p.id=ur.profile_id
 where ur.profile_id=uid and not p.disabled and r.name=any(allowed))
$$;
create function digitalio.portal_dispatch(op text, payload jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=digitalio.session_uid(); mail text; p digitalio.profiles%rowtype;
 inv digitalio.portal_invites%rowtype; roles text[]; cid uuid; rid uuid; target uuid;
 staff boolean; rh boolean; commercial boolean; superadmin boolean; kind text;
 firstn text; lastn text; input_title text; input_details text; v jsonb; new_status text; notif_id uuid;
begin
 if uid is null then raise exception 'authentication required' using errcode='42501'; end if;
 if payload is null or jsonb_typeof(payload)<>'object' or length(payload::text)>18000 then raise exception 'invalid input' using errcode='22023'; end if;
 select lower(email) into mail from auth.users where id=uid;
 select * into p from digitalio.profiles where id=uid;
 if p.disabled then raise exception 'account disabled' using errcode='42501'; end if;
 if op='access' and p.id is null then
   select * into inv from digitalio.portal_invites where email=mail and not revoked and accepted_by is null for update;
   if inv.email is not null then
     insert into digitalio.profiles(id,email,portal_kind) values(uid,mail,'staff') returning * into p;
     insert into digitalio.user_roles(profile_id,role_id) select uid,id from digitalio.roles where name=inv.role_name;
     update digitalio.portal_invites set accepted_by=uid where email=mail;
     insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'invitation_accepted','profile',uid);
   end if;
 end if;
 if op='register' and p.id is null then
   kind:=payload->>'kind';
   if not digitalio.flag('real_collection') or payload->>'consent' is distinct from 'true'
      or kind not in ('candidate','consultant','company') or kind is null
      or (kind='company' and not digitalio.flag('company_accounts'))
      or (kind<>'company' and not digitalio.flag('candidate_accounts')) then
     raise exception 'registration closed' using errcode='42501';
   end if;
   if exists(select 1 from digitalio.portal_invites where email=mail and not revoked) then raise exception 'staff invitation' using errcode='42501'; end if;
   firstn:=btrim(coalesce(payload->>'first_name','')); lastn:=btrim(coalesce(payload->>'last_name',''));
   if length(firstn) not between 1 and 80 or length(lastn) not between 1 and 80 then raise exception 'invalid names' using errcode='22023'; end if;
   insert into digitalio.profiles(id,email,display_name,portal_kind) values(uid,mail,firstn||' '||lastn,kind) returning * into p;
   if kind='company' then
     input_title:=btrim(coalesce(payload->>'company',''));
     if length(input_title) not between 2 and 150 then raise exception 'company required' using errcode='22023'; end if;
     -- A new tenant never joins an existing company by its name or email domain.
     insert into digitalio.companies(name,owner_id) values(input_title,null) returning id into cid;
     insert into digitalio.company_memberships(company_id,profile_id,membership_role,status) values(cid,uid,'owner','active');
     insert into digitalio.company_contacts(company_id,name,email) values(cid,p.display_name,mail);
     insert into digitalio.notifications(audience,message) values('commercial','Nouvel espace entreprise créé.');
   else
     insert into digitalio.candidates(profile_id,first_name,last_name,email) values(uid,firstn,lastn,mail) returning id into cid;
     insert into digitalio.candidate_consents(candidate_id,purpose,granted,policy_version) values(cid,'profile',true,'2026-12-20');
     insert into digitalio.user_roles(profile_id,role_id) select uid,id from digitalio.roles where name='candidate';
     insert into digitalio.notifications(audience,message) values('rh','Un nouveau profil candidat ou consultant a été créé.');
   end if;
   insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'registered','profile',uid);
   return jsonb_build_object('ok',true);
 end if;
 select coalesce(array_agg(r.name),'{}'::text[]) into roles from digitalio.user_roles ur join digitalio.roles r on r.id=ur.role_id where ur.profile_id=uid;
 staff:=p.portal_kind='staff'; superadmin:=digitalio.has_staff(uid,array['super_admin']);
 rh:=digitalio.has_staff(uid,array['super_admin','rh']); commercial:=digitalio.has_staff(uid,array['super_admin','commercial']);
 if op='access' then
   return jsonb_build_object('kind',p.portal_kind,'email',mail,'name',p.display_name,'roles',roles,
     'mfa',staff and auth.jwt()->>'aal' is distinct from 'aal2','admin_enabled',digitalio.flag('admin_accounts'),
     'candidate_enabled',digitalio.flag('candidate_accounts'),'company_enabled',digitalio.flag('company_accounts'),
     'collection_enabled',digitalio.flag('real_collection'),'cv_enabled',digitalio.flag('cv_upload'));
 end if;
 if p.id is null or p.disabled then raise exception 'profile required' using errcode='42501'; end if;
 if op='notifications' or op='read_notification' then
   if (staff and not (rh or commercial or superadmin or digitalio.has_staff(uid,array['editor'])))
    or (p.portal_kind in ('candidate','consultant') and not digitalio.flag('candidate_accounts'))
    or (p.portal_kind='company' and not digitalio.flag('company_accounts')) then raise exception 'access denied' using errcode='42501'; end if;
   if op='read_notification' then
     notif_id:=(payload->>'id')::uuid;
     insert into digitalio.notification_reads(notification_id,profile_id)
     select id,uid from digitalio.notifications where id=notif_id and (recipient_id=uid or (rh and audience='rh') or (commercial and audience='commercial') or (superadmin and audience='super_admin'))
     on conflict do nothing;
     return jsonb_build_object('ok',true);
   end if;
   return coalesce((select jsonb_agg(to_jsonb(x)) from (select n.id,n.message,n.created_at,(r.read_at is not null) as read
     from digitalio.notifications n left join digitalio.notification_reads r on r.notification_id=n.id and r.profile_id=uid
     where n.recipient_id=uid or (rh and n.audience='rh') or (commercial and n.audience='commercial') or (superadmin and n.audience='super_admin')
     order by n.created_at desc limit 100) x),'[]'::jsonb);
 end if;
 if p.portal_kind in ('candidate','consultant') and digitalio.flag('candidate_accounts') then
   select id into cid from digitalio.candidates where profile_id=uid;
   if op='candidate_home' then
     return jsonb_build_object('profile',(select to_jsonb(c)-'profile_id'-'id' from digitalio.candidates c where id=cid),
      'applications',coalesce((select jsonb_agg(to_jsonb(x)) from (select a.id,a.status,a.created_at,j.title from digitalio.applications a left join digitalio.jobs j on j.id=a.job_id where a.candidate_id=cid order by a.created_at desc limit 100)x),'[]'::jsonb),
      'documents',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,original_name,scan_status,created_at from digitalio.candidate_documents where candidate_id=cid order by created_at desc limit 30)x),'[]'::jsonb));
   end if;
   if op='candidate_save' and digitalio.flag('real_collection') then
     if length(coalesce(payload->>'profession',''))>150 or length(coalesce(payload->>'city',''))>100 or length(coalesce(payload->>'phone',''))>30 or length(coalesce(payload->>'search_summary',''))>3000 or length(coalesce(payload->>'availability',''))>120
       or coalesce(payload->>'contract_preference','') not in ('','CDI','CDD','Indépendant','Portage salarial','Mission IT','Stage') then raise exception 'invalid profile' using errcode='22023'; end if;
     update digitalio.candidates set profession=payload->>'profession', city=payload->>'city', phone=payload->>'phone', search_summary=payload->>'search_summary',
       availability=payload->>'availability',contract_preference=payload->>'contract_preference' where id=cid;
     insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'profile_updated','candidate',cid);
     return jsonb_build_object('ok',true);
   end if;
 end if;
 if p.portal_kind='company' and digitalio.flag('company_accounts') then
   select company_id into cid from digitalio.company_memberships where profile_id=uid and status='active' order by created_at limit 1;
   if cid is null then raise exception 'membership required' using errcode='42501'; end if;
   if op='company_home' then
     return jsonb_build_object('company',(select jsonb_build_object('name',name,'sector',sector,'city',city) from digitalio.companies where id=cid),
       'requests',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,ref,title,details,status,created_at from digitalio.company_requests where company_id=cid order by created_at desc limit 100)x),'[]'::jsonb));
   end if;
   if op='company_request' and digitalio.flag('real_collection') then
     input_title:=btrim(coalesce(payload->>'title','')); input_details:=btrim(coalesce(payload->>'details',''));
     if length(input_title) not between 2 and 150 or length(input_details) not between 10 and 5000 then raise exception 'invalid request' using errcode='22023'; end if;
     if exists(select 1 from digitalio.company_requests where company_id=cid and created_at>now()-interval '1 minute') then raise exception 'please wait' using errcode='22023'; end if;
     insert into digitalio.company_requests(ref,company_id,title,details,nature) values('DIO-'||upper(replace(gen_random_uuid()::text,'-','')),cid,input_title,input_details,'information') returning id into rid;
     insert into digitalio.opportunities(company_id,request_id,title) values(cid,rid,input_title);
     insert into digitalio.notifications(audience,message) values('commercial','Une entreprise a transmis un nouveau besoin.');
     insert into digitalio.notifications(recipient_id,message) values(uid,'Votre demande a bien été enregistrée.');
     insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'request_created','company_request',rid);
     return jsonb_build_object('ok',true,'id',rid);
   end if;
 end if;
 if op='admin_home' and (rh or commercial or superadmin or digitalio.has_staff(uid,array['editor'])) then
   return jsonb_build_object(
     'candidates',case when rh then (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select id,first_name,last_name,email,phone,city,profession,contract_preference,search_summary,status,created_at from digitalio.candidates order by created_at desc limit 100)x) else '[]'::jsonb end,
     'requests',case when commercial then (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select r.id,r.ref,r.title,r.details,r.status,c.name as company,r.created_at from digitalio.company_requests r join digitalio.companies c on c.id=r.company_id order by r.created_at desc limit 100)x) else '[]'::jsonb end,
     'counts',jsonb_build_object('candidates',case when rh then (select count(*) from digitalio.candidates) else null end,'requests',case when commercial then (select count(*) from digitalio.company_requests) else null end,'jobs',case when rh then (select count(*) from digitalio.jobs where status='published' and verified and expires_at>now()) else null end),
     'users',case when superadmin then (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select id,email,portal_kind,disabled from digitalio.profiles order by created_at desc limit 100)x) else '[]'::jsonb end,
     'invites',case when superadmin then (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select email,role_name,revoked,accepted_by is not null as accepted from digitalio.portal_invites order by created_at desc limit 100)x) else '[]'::jsonb end,
     'flags',case when superadmin then (select jsonb_object_agg(key,enabled) from digitalio.feature_flags) else '{}'::jsonb end);
 end if;
 if op='candidate_status' and rh then
   target:=(payload->>'id')::uuid; new_status:=payload->>'status';
   if new_status not in ('new','review','qualified','interview','hold','closed','archived') or new_status is null then raise exception 'invalid status' using errcode='22023'; end if;
   update digitalio.candidates set status=new_status where id=target returning profile_id into rid;
   if not found then raise exception 'not found' using errcode='22023'; end if;
   if rid is not null then insert into digitalio.notifications(recipient_id,message) values(rid,'Votre dossier a été mis à jour.'); end if;
   insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'status_updated','candidate',target);
   return jsonb_build_object('ok',true);
 end if;
 if op='request_status' and commercial then
   target:=(payload->>'id')::uuid; new_status:=payload->>'status';
   if new_status not in ('new','review','qualified','meeting','proposal','won','lost','closed') or new_status is null then raise exception 'invalid status' using errcode='22023'; end if;
   update digitalio.company_requests set status=new_status where id=target returning company_id into cid;
   if not found then raise exception 'not found' using errcode='22023'; end if;
   update digitalio.opportunities set stage=new_status where request_id=target;
   insert into digitalio.notifications(recipient_id,message) select profile_id,'Une de vos demandes a été mise à jour.' from digitalio.company_memberships where company_id=cid and status='active';
   insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'status_updated','company_request',target);
   return jsonb_build_object('ok',true);
 end if;
 if op='invite_staff' and superadmin then
   mail:=lower(btrim(coalesce(payload->>'email',''))); kind:=payload->>'role';
   if length(mail)>254 or mail !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or kind not in ('rh','commercial','editor') or kind is null then raise exception 'invalid invitation' using errcode='22023'; end if;
   if exists(select 1 from digitalio.profiles where email=mail) then raise exception 'existing profile' using errcode='22023'; end if;
   insert into digitalio.portal_invites(email,role_name) values(mail,kind) on conflict(email) do nothing;
   if not found then raise exception 'invitation exists' using errcode='22023'; end if;
   insert into digitalio.activity_logs(actor_id,action,entity_type) values(uid,'invitation_created','staff');
   return jsonb_build_object('ok',true);
 end if;
 if op='disable_user' and superadmin then
   target:=(payload->>'id')::uuid;
   if target=uid or exists(select 1 from digitalio.user_roles ur join digitalio.roles r on r.id=ur.role_id where ur.profile_id=target and r.name='super_admin') then raise exception 'cannot disable super admin' using errcode='42501'; end if;
   update digitalio.profiles set disabled=true where id=target;
   insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'account_disabled','profile',target);
   return jsonb_build_object('ok',true);
 end if;
 if op='revoke_invite' and superadmin then
   update digitalio.portal_invites set revoked=true where email=lower(payload->>'email') and role_name<>'super_admin' and accepted_by is null;
   return jsonb_build_object('ok',true);
 end if;
 raise exception 'access denied' using errcode='42501';
end $$;
-- Only the checked dispatcher can be reached from the authenticated REST API.
revoke all on function digitalio.flag(text),digitalio.session_uid(),digitalio.has_staff(uuid,text[]),digitalio.portal_dispatch(text,jsonb) from public,anon,authenticated;
grant usage on schema digitalio to authenticated;
grant execute on function digitalio.portal_dispatch(text,jsonb) to authenticated;
create function public.digitalio_portal(op text,payload jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select digitalio.portal_dispatch(op,payload) $$;
revoke all on function public.digitalio_portal(text,jsonb) from public,anon,authenticated;
grant execute on function public.digitalio_portal(text,jsonb) to authenticated;


