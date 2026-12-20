-- Synthetic accounts and flags are rolled back; no email or actual data.
begin;
update digitalio.feature_flags set enabled=false where key in ('candidate_registration','company_registration','cv_upload','recrutement_it','staffing_it','portage_salarial');
update digitalio.feature_flags set enabled=true where key in ('real_collection','candidate_accounts','company_accounts');
insert into auth.users(id,email,email_confirmed_at) values
 ('11000000-0000-4000-8000-000000000031','registration-candidate@example.invalid',now()),
 ('11000000-0000-4000-8000-000000000032','registration-consultant@example.invalid',now()),
 ('11000000-0000-4000-8000-000000000033','registration-company@example.invalid',now()),
 ('11000000-0000-4000-8000-000000000034','registration-admin@example.invalid',now()),
 ('11000000-0000-4000-8000-000000000035','registration-other@example.invalid',now()),
 ('11000000-0000-4000-8000-000000000036','registration-unverified@example.invalid',null);
update auth.users set encrypted_password='synthetic-hash-not-for-login' where email like 'registration-%@example.invalid';
insert into auth.sessions(id,user_id) select ('22000000-0000-4000-8000-'||right(id::text,12))::uuid,id from auth.users where email like 'registration-%@example.invalid';
insert into digitalio.portal_invites(email,role_name) values ('registration-admin@example.invalid','super_admin');
set local role anon;
do $$declare a jsonb;begin
 a:=public.digitalio_registration_availability();
 if a<> '{"candidate":false,"company":false}'::jsonb then raise exception 'unexpected public availability';end if;
 begin perform 1 from digitalio.portal_consents;raise exception 'anon consent access';exception when insufficient_privilege then null;end;
 begin perform public.digitalio_portal('admin_home');raise exception 'anon admin access';exception when insufficient_privilege then null;end;
end$$;
reset role;
set local role authenticated;
do $$declare a jsonb;begin
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000031","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000031"}',true);
 begin perform public.digitalio_portal('register','{"kind":"candidate","consent":true,"first_name":"Fictif","last_name":"Test"}');raise exception 'closed registration accepted';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000034","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000034"}',true);
 perform public.digitalio_portal('access');
 begin perform public.digitalio_portal('registration_setting','{"key":"candidate_registration","enabled":true}');raise exception 'MFA bypass';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000034","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000034"}',true);
 perform public.digitalio_portal('registration_setting','{"key":"candidate_registration","enabled":true}');
 perform public.digitalio_portal('registration_setting','{"key":"company_registration","enabled":true}');
 begin perform public.digitalio_portal('registration_setting','{"key":"cv_upload","enabled":true}');raise exception 'CV security bypass';exception when invalid_parameter_value then null;end;
 if public.digitalio_registration_availability() <> '{"candidate":true,"company":true}'::jsonb then raise exception 'availability not open';end if;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000031","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000031"}',true);
 begin perform public.digitalio_portal('register','{"kind":"candidate","consent":false,"first_name":"Fictif","last_name":"Test"}');raise exception 'required acknowledgment bypass';exception when insufficient_privilege then null;end;
 perform public.digitalio_portal('register','{"kind":"candidate","consent":true,"first_name":"Fictif","last_name":"Test","city":"Rabat","profession":"Data engineer","phone":"0000000000","pool":true}');
 a:=public.digitalio_portal('candidate_home');
 if a->'profile'->>'profession'<>'Data engineer' or a->>'pool'<>'true' then raise exception 'registration fields not saved';end if;
 perform public.digitalio_portal('candidate_preferences','{"pool":false}');
 if public.digitalio_portal('candidate_home')->>'pool'<>'false' then raise exception 'consent withdrawal not saved';end if;
 begin perform public.digitalio_portal('registration_setting','{"key":"candidate_registration","enabled":false}');raise exception 'candidate edited configuration';exception when insufficient_privilege then null;end;
 begin perform public.digitalio_portal('company_home');raise exception 'cross-role access';exception when insufficient_privilege then null;end;
 begin perform public.digitalio_cv('reserve','{"name":"test.pdf","mime":"application/pdf","size":100}');raise exception 'CV upload enabled';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000032","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000032"}',true);
 perform public.digitalio_portal('register','{"kind":"consultant","consent":true,"first_name":"Consultant","last_name":"Fictif"}');
 if public.digitalio_portal('access')->>'kind'<>'candidate' or public.digitalio_portal('candidate_home')->>'pool'<>'false' then raise exception 'consultant registration failed';end if;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000033","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000033"}',true);
 perform public.digitalio_portal('register','{"kind":"company","consent":true,"first_name":"Client","last_name":"Fictif","company":"Entreprise test","city":"Fès","position":"DSI","phone":"0000000000"}');
 a:=public.digitalio_portal('company_home');
 if a->'company'->>'city'<>'Fès' or a->'contact'->>'position'<>'DSI' then raise exception 'company registration fields failed';end if;
 perform public.digitalio_portal('company_request','{"title":"Test profile data","details":"Demande fictive sur transaction."}');
 if jsonb_array_length(public.digitalio_portal('company_home')->'requests')<>1 then raise exception 'company request missing';end if;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000036","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000036"}',true);
 begin perform public.digitalio_portal('register','{"kind":"candidate","consent":true,"first_name":"Fictif","last_name":"Test"}');raise exception 'unverified mailbox accepted';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000034","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000034"}',true);
 perform public.digitalio_portal('registration_setting','{"key":"candidate_registration","enabled":false}');
 perform public.digitalio_portal('registration_setting','{"key":"company_registration","enabled":false}');
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000035","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000035"}',true);
 begin perform public.digitalio_portal('register','{"kind":"company","consent":true,"first_name":"Fictif","last_name":"Test","company":"Other"}');raise exception 'suspended registration accepted';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000033","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000033"}',true);
 if jsonb_array_length(public.digitalio_portal('company_home')->'requests')<>1 then raise exception 'existing account lost access';end if;
end$$;
reset role;
do $$begin
 if (select count(*) from digitalio.portal_consents where profile_id in ('11000000-0000-4000-8000-000000000031','11000000-0000-4000-8000-000000000032','11000000-0000-4000-8000-000000000033'))<>3 then raise exception 'consent audit missing';end if;
end$$;
select 'public availability, openings, MFA, candidate/consultant/company signup, consent, isolation, CV lock and suspension: passed' as tests;
rollback;
