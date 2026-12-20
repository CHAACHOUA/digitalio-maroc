begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('11000000-0000-4000-8000-000000000021','portal-super@example.invalid',now()),
 ('11000000-0000-4000-8000-000000000022','portal-invite@example.invalid',now());
insert into auth.sessions(id,user_id) select ('22000000-0000-4000-8000-'||right(id::text,12))::uuid,id from auth.users where email in ('portal-super@example.invalid','portal-invite@example.invalid');
insert into digitalio.portal_invites(email,role_name) values ('portal-super@example.invalid','super_admin');
set local role authenticated;
do $$declare a jsonb;begin
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000021","aal":"aal1","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000021"}',true);
 a:=public.digitalio_portal('access');
 if a->>'mfa'<>'true' then raise exception 'MFA not required'; end if;
 begin perform public.digitalio_portal('invite_staff','{"email":"portal-invite@example.invalid","role":"rh"}'); raise exception 'staff action before MFA'; exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000021","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000021"}',true);
 perform public.digitalio_portal('invite_staff','{"email":"portal-invite@example.invalid","role":"rh"}');
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000022","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000022"}',true);
 a:=public.digitalio_portal('access'); if a->'roles'->>0<>'rh' then raise exception 'wrong role'; end if;
 perform public.digitalio_portal('admin_home');
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000021","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000021"}',true);
 perform public.digitalio_portal('disable_user','{"id":"11000000-0000-4000-8000-000000000022"}');
 perform set_config('request.jwt.claims','{"sub":"11000000-0000-4000-8000-000000000022","aal":"aal2","role":"authenticated","session_id":"22000000-0000-4000-8000-000000000022"}',true);
 begin perform public.digitalio_portal('admin_home');raise exception 'disabled user access';exception when insufficient_privilege then null;end;
end$$;
reset role;
select 'Super Admin invitation, mandatory MFA, RH role assignment and immediate revocation: passed' as tests;
rollback;
