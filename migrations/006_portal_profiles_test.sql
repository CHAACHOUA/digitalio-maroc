-- Transactional synthetic authorization tests; no retained users, CVs or messages.
begin;
update digitalio.feature_flags set enabled=true where key in ('real_collection','candidate_accounts','company_accounts','candidate_registration','company_registration');
insert into auth.users(id,email,email_confirmed_at) values
 ('11000000-0000-4000-8000-000000000001','portal-candidate@example.invalid',now()),
 ('11000000-0000-4000-8000-000000000002','portal-company@example.invalid',now()),
 ('11000000-0000-4000-8000-000000000003','portal-rh@example.invalid',now()),
 ('11000000-0000-4000-8000-000000000004','portal-commercial@example.invalid',now()),
 ('11000000-0000-4000-8000-000000000005','portal-company2@example.invalid',now());
update auth.users set encrypted_password='synthetic-hash-not-for-login' where email like 'portal-%@example.invalid';
insert into auth.sessions(id,user_id) select ('22000000-0000-4000-8000-'||right(id::text,12))::uuid,id from auth.users where email like 'portal-%@example.invalid';
insert into digitalio.portal_invites(email,role_name) values ('portal-rh@example.invalid','rh'),('portal-commercial@example.invalid','commercial');
set local role authenticated;
do $$
declare a jsonb; req uuid; candidate uuid;
begin
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1","session_id":"22000000-0000-4000-8000-000000000001"}',true);
 perform public.digitalio_portal('register','{"kind":"candidate","consent":true,"first_name":"Fictif","last_name":"Test"}');
 perform public.digitalio_portal('candidate_save','{"profession":"Développeur","search_summary":"Profil fictif","contract_preference":"CDI","experience_years":"4.5","skills":["Python","SQL"],"linkedin_url":"https://www.linkedin.com/in/fictif"}');
 a:=public.digitalio_portal('candidate_home');
 if a->'profile'->>'profession' <> 'Développeur' then raise exception 'candidate save failed'; end if;
 if a->'profile'->>'experience_years'<>'4.5' or jsonb_array_length(a->'skills')<>2 then raise exception 'enhanced profile failed'; end if;
 begin perform public.digitalio_portal('candidate_save','{"experience_years":"999"}'); raise exception 'invalid experience accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.digitalio_portal('company_save','{"name":"Unauthorized"}'); raise exception 'candidate edited company'; exception when insufficient_privilege then null; end;
 begin perform public.digitalio_portal('admin_home'); raise exception 'candidate gained admin'; exception when insufficient_privilege then null; end;
 begin perform public.digitalio_portal('company_home'); raise exception 'candidate gained company'; exception when insufficient_privilege then null; end;
 begin perform 1 from digitalio.candidates; raise exception 'direct table read allowed'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1","session_id":"22000000-0000-4000-8000-000000000002"}',true);
 perform public.digitalio_portal('register','{"kind":"company","consent":true,"first_name":"Client","last_name":"Test","company":"Entreprise fictive"}');
 perform public.digitalio_portal('company_save','{"name":"Entreprise pilote fictive","city":"Rabat","position":"DSI","phone":"0000000000","sector":"IT","website":"https://example.invalid"}');
 a:=public.digitalio_portal('company_home');
 if a->'company'->>'city'<>'Rabat' or a->'contact'->>'position'<>'DSI' then raise exception 'company save failed'; end if;
 a:=public.digitalio_portal('company_request','{"title":"Test besoin","details":"Demande fictive de plus de dix caractères.","city":"Rabat","headcount":"2","work_mode":"Hybride","target_start":"2027-01-01","skills":"Python, SQL"}');
 req:=(a->>'id')::uuid;
 if public.digitalio_portal('company_home')->'requests'->0->>'headcount'<>'2' or jsonb_array_length(public.digitalio_portal('company_home')->'requests')<>1 then raise exception 'request missing'; end if;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal1","session_id":"22000000-0000-4000-8000-000000000005"}',true);
 perform public.digitalio_portal('register','{"kind":"company","consent":true,"first_name":"Client","last_name":"Test","company":"Entreprise fictive"}');
 if jsonb_array_length(public.digitalio_portal('company_home')->'requests')<>0 then raise exception 'cross-company leakage'; end if;
 begin perform public.digitalio_portal('request_status',jsonb_build_object('id',req,'status','won')); raise exception 'company changed CRM'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1","session_id":"22000000-0000-4000-8000-000000000003"}',true);
 a:=public.digitalio_portal('access');
 if a->>'kind'<>'staff' or a->>'mfa'<>'true' then raise exception 'staff claim failed'; end if;
 begin perform public.digitalio_portal('admin_home'); raise exception 'MFA bypass'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal2","session_id":"22000000-0000-4000-8000-000000000003"}',true);
 a:=public.digitalio_portal('admin_home');
 if jsonb_array_length(a->'candidates'->0->'skills')<>2 then raise exception 'RH skills missing'; end if;
 if jsonb_array_length(a->'candidates')<>1 or jsonb_array_length(a->'requests')<>0 then raise exception 'RH permissions failed'; end if;
 candidate:=(a->'candidates'->0->>'id')::uuid;
 perform public.digitalio_portal('candidate_status',jsonb_build_object('id',candidate,'status','qualified'));
 begin perform public.digitalio_portal('invite_staff','{"email":"x@example.invalid","role":"rh"}'); raise exception 'RH can invite'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal2","session_id":"22000000-0000-4000-8000-000000000004"}',true);
 perform public.digitalio_portal('access');
 a:=public.digitalio_portal('admin_home');
 if a->'requests'->0->>'headcount'<>'2' or a->'requests'->0->>'contact_phone'<>'0000000000' then raise exception 'commercial request fields missing'; end if;
 if jsonb_array_length(a->'candidates')<>0 or jsonb_array_length(a->'requests')<>1 then raise exception 'commercial permissions failed'; end if;
 perform public.digitalio_portal('request_status',jsonb_build_object('id',req,'status','qualified'));
 begin perform public.digitalio_portal('candidate_status',jsonb_build_object('id',candidate,'status','archived')); raise exception 'commercial changed candidate'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1","session_id":"22000000-0000-4000-8000-000000000001"}',true);
 a:=public.digitalio_portal('notifications');
 if jsonb_array_length(a)<>1 then raise exception 'notification missing'; end if;
 perform public.digitalio_portal('read_notification',jsonb_build_object('id',a->0->>'id'));
 if public.digitalio_portal('notifications')->0->>'read'<>'true' then raise exception 'notification read failed'; end if;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1","session_id":"22000000-0000-4000-8000-000000000099"}',true);
 begin perform public.digitalio_portal('candidate_home'); raise exception 'revoked session access'; exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'candidate, company isolation, RH MFA, commercial permissions, notifications and revoked session: passed' as tests;
rollback;
