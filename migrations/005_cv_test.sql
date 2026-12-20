begin;
update digitalio.feature_flags set enabled=true where key in ('real_collection','candidate_accounts','candidate_registration');
insert into auth.users(id,email,email_confirmed_at) values ('11000000-0000-4000-8000-000000000011','portal-cv@example.invalid',now());
update auth.users set encrypted_password='synthetic-hash-not-for-login' where email like 'portal-%@example.invalid';
insert into auth.sessions(id,user_id) values ('22000000-0000-4000-8000-000000000011','11000000-0000-4000-8000-000000000011');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000011","role":"authenticated","aal":"aal1","session_id":"22000000-0000-4000-8000-000000000011"}',true);
select public.digitalio_portal('register','{"kind":"consultant","consent":true,"first_name":"Fictif","last_name":"CV"}');
do $$begin
 begin perform public.digitalio_cv('reserve','{"name":"test.pdf","mime":"application/pdf","size":100}'); raise exception 'disabled upload accepted'; exception when insufficient_privilege then null; end;
end$$;
reset role;
update digitalio.feature_flags set enabled=true where key='cv_upload';
set local role authenticated;
do $$declare a jsonb;begin
 a:=public.digitalio_cv('reserve','{"name":"test.pdf","mime":"application/pdf","size":100}');
 if not digitalio.cv_allow_insert(a->>'path') then raise exception 'own quarantine reservation denied'; end if;
 if digitalio.cv_allow_insert('fake/other-cv') then raise exception 'unreserved path accepted'; end if;
 begin perform public.digitalio_cv('finalize',jsonb_build_object('id',a->>'id')); raise exception 'finalize without actual file'; exception when invalid_parameter_value then null; end;
 perform public.digitalio_cv('cancel',jsonb_build_object('id',a->>'id'));
 if digitalio.cv_allow_insert(a->>'path') then raise exception 'cancelled reservation accepted'; end if;
end$$;
reset role;
select 'CV: flag, owner, reservation, finalization and cancellation: passed' as tests;
rollback;
