-- Account review and unified candidate/consultant profiles.
alter table digitalio.companies
  add column approval_status text not null default 'pending' check(approval_status in ('pending','approved','suspended')),
  add column reviewed_at timestamptz,
  add column reviewed_by uuid references digitalio.profiles(id) on delete set null;
-- Legacy consultants are the same account type; their candidate IDs and files are preserved.
update digitalio.profiles set portal_kind='candidate' where portal_kind='consultant';
-- Future company-facing publications and profile sharing must check this helper.
-- No public profile sharing or job publication is granted by approval alone.
create function digitalio.company_is_approved(member_id uuid, tenant_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from digitalio.companies c
 join digitalio.company_memberships m on m.company_id=c.id
 join digitalio.profiles p on p.id=m.profile_id
 where c.id=tenant_id and c.approval_status='approved'
 and m.profile_id=member_id and m.status='active' and not p.disabled and p.portal_kind='company')
$$;
revoke all on function digitalio.company_is_approved(uuid,uuid) from public,anon,authenticated;
create or replace function digitalio.portal_dispatch(op text, payload jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=digitalio.session_uid(); mail text; p digitalio.profiles%rowtype;
 inv digitalio.portal_invites%rowtype; roles text[]; cid uuid; rid uuid; target uuid;
 staff boolean; rh boolean; commercial boolean; superadmin boolean; kind text;
 firstn text; lastn text; flag_name text; flag_value boolean; input_title text; input_details text; v jsonb; new_status text; notif_id uuid;
begin
 if uid is null then raise exception 'authentication required' using errcode='42501'; end if;
 if payload is null or jsonb_typeof(payload)<>'object' or length(payload::text)>18000 then raise exception 'invalid input' using errcode='22023'; end if;
 select lower(email) into mail from auth.users where id=uid;
 select * into p from digitalio.profiles where id=uid;
 if p.disabled then raise exception 'account disabled' using errcode='42501'; end if;
 if op in ('access','register') and p.id is null then
   -- Serialize profile creation for one authenticated identity.
   perform 1 from auth.users where id=uid for update;
   select * into p from digitalio.profiles where id=uid;
 end if;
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
   if kind='consultant' then kind:='candidate'; end if;
   if not exists(select 1 from auth.users where id=uid and coalesce(encrypted_password,'')<>'') then raise exception 'password required' using errcode='42501';end if;
   if not digitalio.flag('real_collection') or payload->>'consent' is distinct from 'true'
      or kind not in ('candidate','company') or kind is null
      or (kind='company' and not digitalio.flag('company_accounts'))
      or (kind<>'company' and not digitalio.flag('candidate_accounts'))
      or (kind='company' and not digitalio.flag('company_registration'))
      or (kind<>'company' and not digitalio.flag('candidate_registration')) then
     raise exception 'registration closed' using errcode='42501';
   end if;
   if exists(select 1 from digitalio.portal_invites where email=mail and not revoked) then raise exception 'staff invitation' using errcode='42501'; end if;
   firstn:=btrim(coalesce(payload->>'first_name','')); lastn:=btrim(coalesce(payload->>'last_name',''));
   if length(firstn) not between 1 and 80 or length(lastn) not between 1 and 80 then raise exception 'invalid names' using errcode='22023'; end if;
   if length(coalesce(payload->>'phone',''))>30 or length(coalesce(payload->>'city',''))>100 or length(coalesce(payload->>'profession',''))>150 or length(coalesce(payload->>'position',''))>150
       or (payload ? 'pool' and payload->>'pool' not in ('true','false')) then raise exception 'invalid registration fields' using errcode='22023'; end if;
   insert into digitalio.profiles(id,email,display_name,portal_kind) values(uid,mail,firstn||' '||lastn,kind) returning * into p;
   insert into digitalio.portal_consents(profile_id,purpose,policy_version) values(uid,'account','2026-12-20');
   if kind='company' then
     input_title:=btrim(coalesce(payload->>'company',''));
     if length(input_title) not between 2 and 150 then raise exception 'company required' using errcode='22023'; end if;
     -- A new tenant never joins an existing company by its name or email domain.
     insert into digitalio.companies(name,owner_id,city) values(input_title,null,nullif(btrim(payload->>'city'),'')) returning id into cid;
     insert into digitalio.company_memberships(company_id,profile_id,membership_role,status) values(cid,uid,'owner','active');
     insert into digitalio.company_contacts(company_id,name,email,phone,position) values(cid,p.display_name,mail,nullif(btrim(payload->>'phone'),''),nullif(btrim(payload->>'position'),''));
     insert into digitalio.notifications(audience,message) values('commercial','Nouvel espace entreprise créé.'),('super_admin','Une entreprise attend votre validation.');
   else
     insert into digitalio.candidates(profile_id,first_name,last_name,email,phone,city,profession) values(uid,firstn,lastn,mail,nullif(btrim(payload->>'phone'),''),nullif(btrim(payload->>'city'),''),nullif(btrim(payload->>'profession'),'')) returning id into cid;
     insert into digitalio.candidate_consents(candidate_id,purpose,granted,policy_version) values(cid,'profile',true,'2026-12-20');
     insert into digitalio.candidate_consents(candidate_id,purpose,granted,policy_version,recorded_at) values(cid,'talent_pool',coalesce(payload->>'pool','false')='true','2026-12-20',clock_timestamp());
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
   return jsonb_build_object('kind',p.portal_kind,'password_set',exists(select 1 from auth.users where id=uid and coalesce(encrypted_password,'')<>''),'email',mail,'name',p.display_name,'roles',roles,
     'mfa',staff and auth.jwt()->>'aal' is distinct from 'aal2','admin_enabled',digitalio.flag('admin_accounts'),
     'candidate_enabled',digitalio.flag('candidate_accounts'),'company_enabled',digitalio.flag('company_accounts'),
     'collection_enabled',digitalio.flag('real_collection'),
     'candidate_registration',digitalio.flag('real_collection') and digitalio.flag('candidate_accounts') and digitalio.flag('candidate_registration'),
     'company_registration',digitalio.flag('real_collection') and digitalio.flag('company_accounts') and digitalio.flag('company_registration'),'cv_enabled',digitalio.flag('cv_upload'));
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
   if op='candidate_preferences' and digitalio.flag('real_collection') then
     if payload->>'pool' is null or payload->>'pool' not in ('true','false') then raise exception 'invalid preference' using errcode='22023'; end if;
     insert into digitalio.candidate_consents(candidate_id,purpose,granted,policy_version,recorded_at) values(cid,'talent_pool',(payload->>'pool')::boolean,'2026-12-20',clock_timestamp());
     insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'preferences_updated','candidate',cid);
     return jsonb_build_object('ok',true);
   end if;
   if op='candidate_home' then
     return jsonb_build_object('profile',(select to_jsonb(c)-'profile_id'-'id' from digitalio.candidates c where id=cid),
      'pool',coalesce((select granted from digitalio.candidate_consents where candidate_id=cid and purpose='talent_pool' order by recorded_at desc,id desc limit 1),false),
      'skills',coalesce((select jsonb_agg(name order by name) from digitalio.candidate_skills where candidate_id=cid),'[]'::jsonb),
      'applications',coalesce((select jsonb_agg(to_jsonb(x)) from (select a.id,a.status,a.created_at,j.title from digitalio.applications a left join digitalio.jobs j on j.id=a.job_id where a.candidate_id=cid order by a.created_at desc limit 100)x),'[]'::jsonb),
      'documents',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,original_name,scan_status,created_at from digitalio.candidate_documents where candidate_id=cid order by created_at desc limit 30)x),'[]'::jsonb));
   end if;
   if op='candidate_save' and digitalio.flag('real_collection') then
     if length(coalesce(payload->>'profession',''))>150 or length(coalesce(payload->>'city',''))>100 or length(coalesce(payload->>'phone',''))>30 or length(coalesce(payload->>'search_summary',''))>3000 or length(coalesce(payload->>'availability',''))>120
       or coalesce(payload->>'contract_preference','') not in ('','CDI','CDD','Indépendant','Portage salarial','Mission IT','Stage') then raise exception 'invalid profile' using errcode='22023'; end if;
     if payload ? 'experience_years' and coalesce(payload->>'experience_years','')<>'' and
       (payload->>'experience_years' !~ '^[0-9]{1,2}([.][0-9])?$' or (payload->>'experience_years')::numeric>60) then raise exception 'invalid experience' using errcode='22023'; end if;
     if payload ? 'linkedin_url' and coalesce(payload->>'linkedin_url','')<>'' and
       (length(payload->>'linkedin_url')>500 or payload->>'linkedin_url' !~* '^https://([a-z0-9-]+[.])?linkedin[.]com/in/[a-z0-9_%.-]+/?$') then raise exception 'invalid linkedin' using errcode='22023'; end if;
     if payload ? 'skills' and (jsonb_typeof(payload->'skills')<>'array' or jsonb_array_length(payload->'skills')>30 or exists(select 1 from jsonb_array_elements(payload->'skills') item where jsonb_typeof(item)<>'string' or length(btrim(item#>>'{}')) not between 1 and 80)) then raise exception 'invalid skills' using errcode='22023'; end if;
     update digitalio.candidates set experience_years=case when payload ? 'experience_years' then nullif(payload->>'experience_years','')::numeric else experience_years end,
       linkedin_url=case when payload ? 'linkedin_url' then nullif(payload->>'linkedin_url','') else linkedin_url end, profession=payload->>'profession', city=payload->>'city', phone=payload->>'phone', search_summary=payload->>'search_summary',
       availability=payload->>'availability',contract_preference=payload->>'contract_preference' where id=cid;
     if payload ? 'skills' then
       delete from digitalio.candidate_skills where candidate_id=cid;
       insert into digitalio.candidate_skills(candidate_id,name) select distinct cid,btrim(value) from jsonb_array_elements_text(payload->'skills') on conflict do nothing;
     end if;
     insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'profile_updated','candidate',cid);
     return jsonb_build_object('ok',true);
   end if;
 end if;
 if p.portal_kind='company' and digitalio.flag('company_accounts') then
   select company_id into cid from digitalio.company_memberships where profile_id=uid and status='active' order by created_at limit 1;
   if cid is null then raise exception 'membership required' using errcode='42501'; end if;
   if op='company_home' then
     return jsonb_build_object('company',(select jsonb_build_object('name',name,'sector',sector,'city',city,'website',website,'approval_status',approval_status) from digitalio.companies where id=cid),
       'contact',(select jsonb_build_object('name',name,'position',position,'phone',phone,'email',email) from digitalio.company_contacts where company_id=cid and lower(email)=mail order by created_at limit 1),
       'approved',digitalio.company_is_approved(uid,cid),'owner',exists(select 1 from digitalio.company_memberships where company_id=cid and profile_id=uid and status='active' and membership_role='owner'),
       'requests',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,ref,title,details,status,created_at,city,work_mode,headcount,target_start,skills from digitalio.company_requests where company_id=cid order by created_at desc limit 100)x),'[]'::jsonb));
   end if;
   if op='company_save' and digitalio.flag('real_collection') then
     if not exists(select 1 from digitalio.company_memberships where profile_id=uid and company_id=cid and status='active' and membership_role='owner') then raise exception 'owner required' using errcode='42501'; end if;
     if length(btrim(coalesce(payload->>'name',''))) not between 2 and 150 or length(coalesce(payload->>'sector',''))>150 or length(coalesce(payload->>'city',''))>100 or length(coalesce(payload->>'website',''))>500 or (coalesce(payload->>'website','')<>'' and payload->>'website' !~* '^https?://[^[:space:]]+$') or length(coalesce(payload->>'phone',''))>30 or length(coalesce(payload->>'position',''))>150 then raise exception 'invalid company profile' using errcode='22023'; end if;
     update digitalio.companies set name=btrim(payload->>'name'),sector=payload->>'sector',city=payload->>'city',website=nullif(payload->>'website','') where id=cid;
     update digitalio.company_contacts set position=payload->>'position',phone=payload->>'phone' where company_id=cid and lower(email)=mail;
     if not found then insert into digitalio.company_contacts(company_id,name,email,position,phone) values(cid,coalesce(p.display_name,mail),mail,payload->>'position',payload->>'phone'); end if;
     insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'company_updated','company',cid);
     return jsonb_build_object('ok',true);
   end if;
   if op='company_request' and digitalio.flag('real_collection') then
     input_title:=btrim(coalesce(payload->>'title','')); input_details:=btrim(coalesce(payload->>'details',''));
     if length(input_title) not between 2 and 150 or length(input_details) not between 10 and 5000 then raise exception 'invalid request' using errcode='22023'; end if;
     if exists(select 1 from digitalio.company_requests where company_id=cid and created_at>now()-interval '1 minute') then raise exception 'please wait' using errcode='22023'; end if;
     if length(coalesce(payload->>'city',''))>100 or length(coalesce(payload->>'skills',''))>1000 or coalesce(payload->>'work_mode','') not in ('','Présentiel','Hybride','Télétravail') or (coalesce(payload->>'headcount','')<>'' and (payload->>'headcount' !~ '^[0-9]{1,3}$' or (payload->>'headcount')::int not between 1 and 500)) or (coalesce(payload->>'target_start','')<>'' and payload->>'target_start' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') then raise exception 'invalid request parameters' using errcode='22023'; end if;
     insert into digitalio.company_requests(ref,company_id,contact_id,title,details,nature,city,work_mode,headcount,target_start,skills) values('DIO-'||upper(replace(gen_random_uuid()::text,'-','')),cid,(select id from digitalio.company_contacts where company_id=cid and lower(email)=mail order by created_at limit 1),input_title,input_details,'information',nullif(payload->>'city',''),nullif(payload->>'work_mode',''),nullif(payload->>'headcount','')::int,nullif(payload->>'target_start','')::date,nullif(payload->>'skills','')) returning id into rid;
     insert into digitalio.opportunities(company_id,request_id,title) values(cid,rid,input_title);
     insert into digitalio.notifications(audience,message) values('commercial','Une entreprise a transmis un nouveau besoin.');
     insert into digitalio.notifications(recipient_id,message) values(uid,'Votre demande a bien été enregistrée.');
     insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'request_created','company_request',rid);
     return jsonb_build_object('ok',true,'id',rid);
   end if;
 end if;
 if op='admin_home' and (rh or commercial or superadmin or digitalio.has_staff(uid,array['editor'])) then
   return jsonb_build_object(
     'candidates',case when rh then (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select c.id,first_name,last_name,email,phone,city,profession,experience_years,availability,contract_preference,search_summary,status,c.created_at,coalesce((select jsonb_agg(s.name order by s.name) from digitalio.candidate_skills s where s.candidate_id=c.id),'[]'::jsonb) as skills from digitalio.candidates c order by c.created_at desc limit 100)x) else '[]'::jsonb end,
     'requests',case when commercial then (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select r.id,r.ref,r.title,r.details,r.status,c.name as company,r.created_at,r.city,r.work_mode,r.headcount,r.target_start,r.skills,cc.name as contact_name,cc.email as contact_email,cc.phone as contact_phone from digitalio.company_requests r join digitalio.companies c on c.id=r.company_id left join digitalio.company_contacts cc on cc.id=r.contact_id and cc.company_id=r.company_id order by r.created_at desc limit 100)x) else '[]'::jsonb end,
     'counts',jsonb_build_object('candidates',case when rh then (select count(*) from digitalio.candidates) else null end,'requests',case when commercial then (select count(*) from digitalio.company_requests) else null end,'jobs',case when rh then (select count(*) from digitalio.jobs where status='published' and verified and expires_at>now()) else null end),
     'companies',case when superadmin then (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
       select c.id,c.name,c.city,c.sector,c.website,c.approval_status,c.created_at,c.reviewed_at,
       (select jsonb_build_object('name',cc.name,'email',cc.email,'phone',cc.phone,'position',cc.position) from digitalio.company_contacts cc where cc.company_id=c.id order by cc.created_at limit 1) as contact
       from digitalio.companies c order by (c.approval_status='pending') desc,c.created_at desc limit 100)x) else '[]'::jsonb end,
     'users',case when superadmin then (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select id,email,portal_kind,disabled from digitalio.profiles order by created_at desc limit 100)x) else '[]'::jsonb end,
     'invites',case when superadmin then (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select email,role_name,revoked,accepted_by is not null as accepted from digitalio.portal_invites order by created_at desc limit 100)x) else '[]'::jsonb end,
     'activity',case when superadmin then (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select l.action,l.entity_type,l.created_at,actor_profile.email as actor from digitalio.activity_logs l left join digitalio.profiles actor_profile on actor_profile.id=l.actor_id order by l.created_at desc limit 100)x) else '[]'::jsonb end,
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
 if op='company_review' and superadmin then
   target:=(payload->>'id')::uuid; new_status:=payload->>'status';
   if new_status is null or new_status not in ('approved','suspended','pending') then raise exception 'invalid approval' using errcode='22023';end if;
   update digitalio.companies set approval_status=new_status,reviewed_at=now(),reviewed_by=uid where id=target;
   if not found then raise exception 'company not found' using errcode='22023';end if;
   insert into digitalio.notifications(recipient_id,message)
     select profile_id,case new_status when 'approved' then 'Votre entreprise a été validée par Digitalio.' when 'suspended' then 'La validation de votre entreprise a été suspendue.' else 'Votre entreprise est en attente de validation.' end
     from digitalio.company_memberships where company_id=target and status='active';
   insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'company_'||new_status,'company',target);
   return jsonb_build_object('ok',true);
 end if;
 if op='registration_setting' and superadmin then
   flag_name:=payload->>'key';
   if flag_name is null or flag_name not in ('candidate_registration','company_registration') or jsonb_typeof(payload->'enabled') is distinct from 'boolean' then raise exception 'invalid setting' using errcode='22023'; end if;
   flag_value:=(payload->>'enabled')::boolean;
   if flag_value and (not digitalio.flag('real_collection') or (flag_name='candidate_registration' and not digitalio.flag('candidate_accounts')) or (flag_name='company_registration' and not digitalio.flag('company_accounts'))) then raise exception 'prerequisite missing' using errcode='42501'; end if;
   update digitalio.feature_flags set enabled=flag_value where key=flag_name;
   insert into digitalio.activity_logs(actor_id,action,entity_type) values(uid,case when flag_value then 'registration_opened' else 'registration_closed' end,flag_name);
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
