-- Synthetic jobs and users in a single transaction: nothing is published permanently.
begin;
update digitalio.feature_flags set enabled=true where key in ('real_collection','candidate_accounts','candidate_registration','company_accounts','company_registration','admin_accounts');
update digitalio.feature_flags set enabled=false where key in ('recrutement_it','staffing_it','portage_salarial','cv_upload');
insert into auth.users(id,email,email_confirmed_at,encrypted_password) values
 ('11000000-0000-4000-8000-000000000091','jobs-admin@example.invalid',now(),null),
 ('11000000-0000-4000-8000-000000000092','jobs-rh@example.invalid',now(),null),
 ('11000000-0000-4000-8000-000000000093','jobs-candidate@example.invalid',now(),'synthetic'),
 ('11000000-0000-4000-8000-000000000094','jobs-other@example.invalid',now(),'synthetic'),
 ('11000000-0000-4000-8000-000000000095','jobs-company@example.invalid',now(),'synthetic'),
 ('11000000-0000-4000-8000-000000000096','jobs-commercial@example.invalid',now(),null);
insert into auth.sessions(id,user_id) select ('22000000-0000-4000-8000-'||right(id::text,12))::uuid,id from auth.users where email like 'jobs-%@example.invalid';
insert into digitalio.portal_invites(email,role_name) values ('jobs-admin@example.invalid','super_admin'),('jobs-rh@example.invalid','rh'),('jobs-commercial@example.invalid','commercial');
set local role authenticated;
do $$declare a jsonb;jid uuid;aid uuid;cid uuid;slugv text;job jsonb;begin
 job:=jsonb_build_object('title','Offre fictive test IT','description','Description de test suffisamment longue.','missions','Missions fictives pour le test.','skills','SQL, Python','tech','Python, SQL','field','Data','city','Rabat','contract','CDI','mode','Hybride','experience','2 ans','expires',(current_date+10)::text);
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000091","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000091"}',true);
 perform public.digitalio_portal('access');
 begin perform public.digitalio_job_portal('job_save',job);raise exception 'MFA bypass';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000091","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000091"}',true);
 jid:=(public.digitalio_job_portal('job_save',job)->>'id')::uuid;
 if exists(select 1 from jsonb_array_elements(public.digitalio_public_jobs()) x where x->>'title'='Offre fictive test IT') then raise exception 'draft public';end if;
 begin perform public.digitalio_job_portal('job_status',jsonb_build_object('id',jid,'status','published'));raise exception 'unconfirmed publication';exception when insufficient_privilege then null;end;
 perform public.digitalio_job_portal('job_status',jsonb_build_object('id',jid,'status','published','confirmed',true));
 select x->>'slug' into slugv from jsonb_array_elements(public.digitalio_public_jobs()) x where x->>'title'='Offre fictive test IT';
 if slugv is null then raise exception 'publication absent';end if;
 if exists(select 1 from jsonb_array_elements(public.digitalio_public_jobs()) x where x->>'slug'=slugv and (x?'id' or x?'submitted_by' or x?'company_id')) then raise exception 'private data exposed';end if;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000093","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000093"}',true);
 perform public.digitalio_portal('register','{"kind":"candidate","consent":true,"first_name":"Fictif","last_name":"Jobs"}');
 a:=public.digitalio_job_portal('job_apply',jsonb_build_object('slug',slugv,'consent',true,'message','Test fictif'));
 aid:=(a->>'id')::uuid;if a->>'created'<>'true' then raise exception 'application absent';end if;
 if public.digitalio_job_portal('job_apply',jsonb_build_object('slug',slugv,'consent',true))->>'created'<>'false' then raise exception 'duplicate application';end if;
 begin perform public.digitalio_job_portal('ats_home');raise exception 'candidate saw ATS';exception when insufficient_privilege then null;end;
 begin perform public.digitalio_job_portal('application_status',jsonb_build_object('id',aid,'status','qualified'));raise exception 'candidate updated status';exception when insufficient_privilege then null;end;
 perform public.digitalio_job_portal('job_apply','{"slug":"","consent":true}');
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000094","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000094"}',true);
 perform public.digitalio_portal('register','{"kind":"candidate","consent":true,"first_name":"Fictif","last_name":"Autre"}');
 if jsonb_array_length(public.digitalio_portal('candidate_home')->'applications')<>0 then raise exception 'cross candidate leak';end if;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000095","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000095"}',true);
 perform public.digitalio_portal('register','{"kind":"company","consent":true,"first_name":"Fictif","last_name":"Entreprise","company":"Entreprise fictive jobs"}');
 begin perform public.digitalio_job_portal('company_propose',job);raise exception 'company submitted without approval';exception when insufficient_privilege then null;end;
 begin perform public.digitalio_job_portal('ats_home');raise exception 'company saw ATS';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000096","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000096"}',true);
 perform public.digitalio_portal('access');
 begin perform public.digitalio_job_portal('ats_home');raise exception 'sales saw ATS';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000092","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000092"}',true);
 perform public.digitalio_portal('access');
 select (x->>'candidate_id')::uuid into cid from jsonb_array_elements(public.digitalio_job_portal('ats_home')->'applications') x where x->>'id'=aid::text;
 if cid is null then raise exception 'application missing in ATS';end if;
 perform public.digitalio_job_portal('candidate_note',jsonb_build_object('id',cid,'body','Note fictive interne'));
 perform public.digitalio_job_portal('application_status',jsonb_build_object('id',aid,'status','interview'));
 perform public.digitalio_job_portal('job_status',jsonb_build_object('id',jid,'status','filled'));
 if exists(select 1 from jsonb_array_elements(public.digitalio_public_jobs()) x where x->>'slug'=slugv) then raise exception 'closed offer public';end if;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000093","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000093"}',true);
 if not exists(select 1 from jsonb_array_elements(public.digitalio_portal('candidate_home')->'applications') x where x->>'id'=aid::text and x->>'status'='interview') then raise exception 'candidate cannot see status';end if;
 begin perform public.digitalio_job_portal('candidate_notes',jsonb_build_object('id',cid));raise exception 'candidate read private notes';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000094","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000094"}',true);
 begin perform public.digitalio_job_portal('job_apply',jsonb_build_object('slug',slugv,'consent',true));raise exception 'closed job accepted';exception when insufficient_privilege then null;end;
end$$;
reset role;
set local role anon;
do $$begin
 perform public.digitalio_public_jobs();
 begin perform public.digitalio_job_portal('ats_home');raise exception 'anonymous ATS';exception when insufficient_privilege then null;end;
 begin perform 1 from digitalio.jobs;raise exception 'anonymous private table';exception when insufficient_privilege then null;end;
end$$;
reset role;
select 'Job publication, explicit validation, MFA, application deduplication, private ATS, notes, closure and tenant denial: passed' as tests;
rollback;
