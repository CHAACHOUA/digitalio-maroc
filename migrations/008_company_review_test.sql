-- Synthetic accounts: all changes rolled back; no real authentication or email.
begin;
update digitalio.feature_flags set enabled=true where key in ('real_collection','candidate_accounts','candidate_registration','company_accounts','company_registration','admin_accounts');
insert into auth.users(id,email,email_confirmed_at,encrypted_password) values
 ('11000000-0000-4000-8000-000000000081','review-company@example.invalid',now(),'synthetic'),
 ('11000000-0000-4000-8000-000000000082','review-candidate@example.invalid',now(),'synthetic'),
 ('11000000-0000-4000-8000-000000000083','review-admin@example.invalid',now(),null),
 ('11000000-0000-4000-8000-000000000084','review-commercial@example.invalid',now(),null),
 ('11000000-0000-4000-8000-000000000085','review-passwordless@example.invalid',now(),null);
insert into auth.sessions(id,user_id) select ('22000000-0000-4000-8000-'||right(id::text,12))::uuid,id from auth.users where email like 'review-%@example.invalid';
insert into digitalio.portal_invites(email,role_name) values ('review-admin@example.invalid','super_admin'),('review-commercial@example.invalid','commercial');
set local role authenticated;
do $$declare a jsonb; cid uuid; begin
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000085","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000085"}',true);
 if public.digitalio_portal('access')->>'password_set'<>'false' then raise exception 'missing password status';end if;
 begin perform public.digitalio_portal('register','{"kind":"candidate","consent":true,"first_name":"Demo","last_name":"Test"}');raise exception 'passwordless signup allowed';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000082","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000082"}',true);
 perform public.digitalio_portal('register','{"kind":"consultant","consent":true,"first_name":"Demo","last_name":"Test"}');
 if public.digitalio_portal('access')->>'kind'<>'candidate' then raise exception 'consultant still separate';end if;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000081","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000081"}',true);
 perform public.digitalio_portal('register','{"kind":"company","consent":true,"first_name":"Demo","last_name":"Entreprise","company":"Entreprise fictive validation"}');
 a:=public.digitalio_portal('company_home');
 if a->'company'->>'approval_status'<>'pending' or a->>'approved'<>'false' then raise exception 'new company was approved';end if;
 begin perform public.digitalio_portal('admin_home');raise exception 'company reads candidate directory';exception when insufficient_privilege then null;end;
 begin perform public.digitalio_portal('candidate_home');raise exception 'company reads candidate profile';exception when insufficient_privilege then null;end;
 begin perform public.digitalio_portal('publish_job','{}');raise exception 'company publishes';exception when insufficient_privilege then null;end;
 begin perform 1 from digitalio.candidates;raise exception 'direct candidate read';exception when insufficient_privilege then null;end;
 begin perform 1 from digitalio.companies;raise exception 'direct company read';exception when insufficient_privilege then null;end;
 -- A private need remains distinct from a published job and can still be submitted.
 perform public.digitalio_portal('company_request','{"title":"Test","details":"Demande confidentielle de test"}');
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000083","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000083"}',true);
 perform public.digitalio_portal('access');
 begin perform public.digitalio_portal('company_review','{}');raise exception 'MFA bypass';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000083","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000083"}',true);
 select (x->>'id')::uuid into cid from jsonb_array_elements(public.digitalio_portal('admin_home')->'companies') x where x->>'name'='Entreprise fictive validation';
 if cid is null then raise exception 'company missing in admin';end if;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000084","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000084"}',true);
 perform public.digitalio_portal('access');
 begin perform public.digitalio_portal('company_review',jsonb_build_object('id',cid,'status','approved'));raise exception 'commercial approval accepted';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000081","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000081"}',true);
 begin perform public.digitalio_portal('company_review',jsonb_build_object('id',cid,'status','approved'));raise exception 'self approval accepted';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000083","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000083"}',true);
 perform public.digitalio_portal('company_review',jsonb_build_object('id',cid,'status','approved'));
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000081","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000081"}',true);
 if public.digitalio_portal('company_home')->>'approved'<>'true' then raise exception 'approval not effective';end if;
 begin perform public.digitalio_portal('admin_home');raise exception 'approved company accessed RH data';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000083","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000083"}',true);
 perform public.digitalio_portal('company_review',jsonb_build_object('id',cid,'status','suspended'));
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000081","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000081"}',true);
 if public.digitalio_portal('company_home')->>'approved'<>'false' then raise exception 'suspension failed';end if;
end$$;
reset role;
select 'Password required, unified profiles, pending by default, MFA-only review, no candidate access or publication, private needs and suspension: passed' as tests;
rollback;
