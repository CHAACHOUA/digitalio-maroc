-- Synthetic accounts and dossiers only. The transaction is rolled back.
begin;
update digitalio.feature_flags set enabled = true
where key in ('real_collection','candidate_accounts','candidate_registration','company_accounts','company_registration','admin_accounts');
insert into auth.users(id,email,email_confirmed_at,encrypted_password) values
 ('11000000-0000-4000-8000-000000000111','dossier-admin@example.invalid',now(),null),
 ('11000000-0000-4000-8000-000000000112','dossier-candidate@example.invalid',now(),'synthetic'),
 ('11000000-0000-4000-8000-000000000113','dossier-other@example.invalid',now(),'synthetic'),
 ('11000000-0000-4000-8000-000000000114','dossier-company@example.invalid',now(),'synthetic');
insert into auth.sessions(id,user_id)
select ('22000000-0000-4000-8000-'||right(id::text,12))::uuid,id
from auth.users where email like 'dossier-%@example.invalid';
insert into digitalio.portal_invites(email,role_name) values ('dossier-admin@example.invalid','super_admin');

set local role authenticated;
do $$
declare
  admin_claims text := '{"sub":"11000000-0000-4000-8000-000000000111","aal":"aal2","session_id":"22000000-0000-4000-8000-000000000111"}';
  candidate_claims text := '{"sub":"11000000-0000-4000-8000-000000000112","aal":"aal1","session_id":"22000000-0000-4000-8000-000000000112"}';
  other_claims text := '{"sub":"11000000-0000-4000-8000-000000000113","aal":"aal1","session_id":"22000000-0000-4000-8000-000000000113"}';
  company_claims text := '{"sub":"11000000-0000-4000-8000-000000000114","aal":"aal1","session_id":"22000000-0000-4000-8000-000000000114"}';
  content jsonb := '{"title":"Consultante BI","domain":"Data et intelligence artificielle","experience":"5","availability":"Sous 1 mois","summary":"Pilotage de tableaux de bord","skills":"SQL","missions":"Automatisation de rapports dans la distribution","email":"private@example.invalid","cv_key":"prive.pdf"}';
  company_id uuid;
  ref_id text;
  candidate_revision integer;
  result jsonb;
begin
  perform set_config('request.jwt.claims',candidate_claims,true);
  perform public.digitalio_portal('register','{"kind":"candidate","consent":true,"first_name":"Fictive","last_name":"Confidentielle"}');
  perform public.digitalio_skill_dossier('dossier_candidate_save',jsonb_build_object('content',content,'sharing_allowed',true,'revision',0));
  result := public.digitalio_skill_dossier('dossier_candidate_home');
  ref_id := result->>'ref';
  if ref_id is null or result->>'status' <> 'pending' then raise exception 'submission not generated'; end if;
  begin
    perform public.digitalio_skill_dossier('dossier_admin_list');
    raise exception 'candidate can list private dossiers';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claims',other_claims,true);
  perform public.digitalio_portal('register','{"kind":"candidate","consent":true,"first_name":"Autre","last_name":"Profil"}');
  if public.digitalio_skill_dossier('dossier_candidate_home') is not null then raise exception 'cross-candidate disclosure'; end if;

  perform set_config('request.jwt.claims',company_claims,true);
  perform public.digitalio_portal('register','{"kind":"company","consent":true,"first_name":"Contact","last_name":"Fictif","company":"Entreprise fictive dossier"}');
  begin
    perform public.digitalio_skill_dossier('dossier_catalogue');
    raise exception 'pending company can browse';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claims',replace(admin_claims,'aal2','aal1'),true);
  perform public.digitalio_portal('access');
  begin
    perform public.digitalio_skill_dossier('dossier_admin_view',jsonb_build_object('ref',ref_id));
    raise exception 'staff without MFA can read a submission';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',admin_claims,true);
  select (x->>'id')::uuid into company_id from jsonb_array_elements(public.digitalio_portal('admin_home')->'companies') x
  where x->>'name' = 'Entreprise fictive dossier';
  perform public.digitalio_portal('company_review',jsonb_build_object('id',company_id,'status','approved'));

  perform set_config('request.jwt.claims',company_claims,true);
  if jsonb_array_length(public.digitalio_skill_dossier('dossier_catalogue')) <> 0 then raise exception 'unreviewed dossier visible'; end if;
  begin
    perform public.digitalio_skill_dossier('dossier_company_view',jsonb_build_object('ref',ref_id));
    raise exception 'unreviewed dossier visible by reference';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claims',admin_claims,true);
  begin
    perform public.digitalio_skill_dossier('dossier_admin_publish',jsonb_build_object('ref',ref_id,
      'content',content || '{"missions":"Fictive Confidentielle, private@example.invalid"}','revision',1,'reviewed',true));
    raise exception 'identifying content published';
  exception when sqlstate 'PT422' then null; end;
  perform public.digitalio_skill_dossier('dossier_admin_publish',jsonb_build_object('ref',ref_id,'content',content,'revision',1,'reviewed',true));

  perform set_config('request.jwt.claims',company_claims,true);
  result := public.digitalio_skill_dossier('dossier_catalogue','{"query":"SQL"}');
  if jsonb_array_length(result) <> 1 or result->0->>'ref' <> ref_id then raise exception 'search did not return dossier'; end if;
  result := public.digitalio_skill_dossier('dossier_company_view',jsonb_build_object('ref',ref_id));
  if result->'content'->>'title' <> 'Consultante BI' or result::text ~ 'private@example|prive.pdf|Confidentielle|candidate_id|submission'
    then raise exception 'incorrect public projection'; end if;
  begin
    perform public.digitalio_portal('candidate_home');
    raise exception 'company read private profile';
  exception when insufficient_privilege then null; end;

  perform set_config('request.jwt.claims',candidate_claims,true);
  begin
    perform public.digitalio_skill_dossier('dossier_candidate_save',jsonb_build_object('content',content,'sharing_allowed',true,'revision',1));
    raise exception 'stale revision accepted';
  exception when sqlstate 'PT409' then null; end;
  perform public.digitalio_skill_dossier('dossier_candidate_save',jsonb_build_object('content',content,'sharing_allowed',true,'revision',2));
  perform set_config('request.jwt.claims',company_claims,true);
  if jsonb_array_length(public.digitalio_skill_dossier('dossier_catalogue')) <> 0 then raise exception 'modified dossier remains visible'; end if;

  perform set_config('request.jwt.claims',admin_claims,true);
  perform public.digitalio_skill_dossier('dossier_admin_publish',jsonb_build_object('ref',ref_id,'content',content,'revision',3,'reviewed',true));
  perform public.digitalio_portal('company_review',jsonb_build_object('id',company_id,'status','suspended'));
  perform set_config('request.jwt.claims',company_claims,true);
  begin
    perform public.digitalio_skill_dossier('dossier_catalogue');
    raise exception 'suspended company can browse';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',admin_claims,true);
  perform public.digitalio_portal('company_review',jsonb_build_object('id',company_id,'status','approved'));

  perform set_config('request.jwt.claims',candidate_claims,true);
  candidate_revision := (public.digitalio_skill_dossier('dossier_candidate_home')->>'revision')::integer;
  perform public.digitalio_skill_dossier('dossier_candidate_withdraw',jsonb_build_object('revision',candidate_revision));
  perform set_config('request.jwt.claims',company_claims,true);
  begin
    perform public.digitalio_skill_dossier('dossier_company_view',jsonb_build_object('ref',ref_id));
    raise exception 'withdrawn dossier visible';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',admin_claims,true);
  begin
    perform public.digitalio_skill_dossier('dossier_admin_publish',jsonb_build_object('ref',ref_id,'content',content,'revision',candidate_revision+1,'reviewed',true));
    raise exception 'staff published without candidate sharing permission';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
set local role anon;
do $$
begin
  begin
    perform public.digitalio_skill_dossier('dossier_catalogue');
    raise exception 'anonymous dossier catalogue';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'Dossier submission, authorization, MFA, data projection, revisions, suspension and withdrawal: passed' as tests;
rollback;
