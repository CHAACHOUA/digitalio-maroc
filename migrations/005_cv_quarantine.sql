-- Quarantine only: no read or download policy, even for an authenticated RH.
-- Activation remains off until a real malware scanner has been integrated and tested.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('digitalio-cv-quarantine','digitalio-cv-quarantine',false,3145728,array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict(id) do nothing;
alter table digitalio.candidate_documents add column uploaded_at timestamptz;
create function digitalio.cv_allow_insert(object_name text) returns boolean language sql stable security definer set search_path='' as $$
 select digitalio.flag('cv_upload') and digitalio.flag('real_collection') and digitalio.flag('candidate_accounts')
 and exists(select 1 from digitalio.candidate_documents d join digitalio.candidates c on c.id=d.candidate_id join digitalio.profiles p on p.id=c.profile_id
 where c.profile_id=digitalio.session_uid() and not p.disabled and d.storage_key=object_name and d.scan_status='pending' and d.uploaded_at is null and d.created_at>now()-interval '10 minutes')
$$;
revoke all on function digitalio.cv_allow_insert(text) from public,anon,authenticated;
grant execute on function digitalio.cv_allow_insert(text) to authenticated;
create policy digitalio_quarantine_insert on storage.objects for insert to authenticated
with check (bucket_id='digitalio-cv-quarantine' and digitalio.cv_allow_insert(name));
-- Restrictive policies prevent other broad Storage policies on this shared project
-- from granting access to the Digitalio quarantine.
create policy digitalio_quarantine_no_select on storage.objects as restrictive for select to public using(bucket_id<>'digitalio-cv-quarantine');
create policy digitalio_quarantine_no_update on storage.objects as restrictive for update to public using(bucket_id<>'digitalio-cv-quarantine') with check(bucket_id<>'digitalio-cv-quarantine');
create policy digitalio_quarantine_no_delete on storage.objects as restrictive for delete to public using(bucket_id<>'digitalio-cv-quarantine');
create policy digitalio_quarantine_insert_guard on storage.objects as restrictive for insert to authenticated with check(bucket_id<>'digitalio-cv-quarantine' or digitalio.cv_allow_insert(name));
create policy digitalio_quarantine_no_anon_insert on storage.objects as restrictive for insert to anon with check(bucket_id<>'digitalio-cv-quarantine');

create function digitalio.cv_dispatch(op text,payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=digitalio.session_uid(); cid uuid; doc_id uuid; storage_path text; filename text; mime text; sz bigint;
begin
 if uid is null or not digitalio.flag('candidate_accounts') or not digitalio.flag('real_collection') or not digitalio.flag('cv_upload') then raise exception 'upload closed' using errcode='42501'; end if;
 select c.id into cid from digitalio.candidates c join digitalio.profiles p on p.id=c.profile_id where c.profile_id=uid and not p.disabled and p.portal_kind in ('candidate','consultant');
 if cid is null then raise exception 'access denied' using errcode='42501'; end if;
 if op='reserve' then
   -- Serialize per-candidate reservations and cap abandoned reservations.
   perform 1 from digitalio.candidates where id=cid for update;
   if (select count(*) from digitalio.candidate_documents where candidate_id=cid)>=10 then raise exception 'document limit' using errcode='22023'; end if;
   filename:=payload->>'name'; mime:=payload->>'mime'; sz:=(payload->>'size')::bigint;
   if filename is null or length(filename) not between 1 and 150 or filename ~ '[[:cntrl:]/\\]' or sz is null or sz not between 1 and 3145728 or mime not in ('application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document') or mime is null then raise exception 'invalid document' using errcode='22023'; end if;
   doc_id:=gen_random_uuid(); storage_path:=uid::text||'/'||doc_id::text;
   insert into digitalio.candidate_documents(id,candidate_id,storage_key,original_name,media_type,byte_size) values(doc_id,cid,storage_path,filename,mime,sz);
   return jsonb_build_object('id',doc_id,'path',storage_path);
 end if;
 doc_id:=(payload->>'id')::uuid;
 select d.storage_key into storage_path from digitalio.candidate_documents d where d.id=doc_id and d.candidate_id=cid and d.uploaded_at is null;
 if storage_path is null then raise exception 'document unavailable' using errcode='42501'; end if;
 if op='cancel' then
   delete from digitalio.candidate_documents where id=doc_id and not exists(select 1 from storage.objects where bucket_id='digitalio-cv-quarantine' and name=storage_path);
   return jsonb_build_object('ok',true);
 end if;
 if op='finalize' then
   if not exists(select 1 from storage.objects o join digitalio.candidate_documents d on d.id=doc_id where o.bucket_id='digitalio-cv-quarantine' and o.name=storage_path and (o.metadata->>'size')::bigint=d.byte_size) then raise exception 'upload not confirmed' using errcode='22023'; end if;
   update digitalio.candidate_documents set uploaded_at=now() where id=doc_id;
   insert into digitalio.notifications(audience,message) values('rh','Un CV a été déposé en quarantaine. Il sera accessible après contrôle de sécurité.');
   insert into digitalio.notifications(recipient_id,message) values(uid,'Votre CV a été reçu et attend son contrôle de sécurité.');
   insert into digitalio.activity_logs(actor_id,action,entity_type,entity_id) values(uid,'cv_quarantined','document',doc_id);
   return jsonb_build_object('ok',true);
 end if;
 raise exception 'access denied' using errcode='42501';
end $$;
revoke all on function digitalio.cv_dispatch(text,jsonb) from public,anon,authenticated;
grant execute on function digitalio.cv_dispatch(text,jsonb) to authenticated;
create function public.digitalio_cv(op text,payload jsonb) returns jsonb language sql security invoker set search_path='' as $$select digitalio.cv_dispatch(op,payload)$$;
revoke all on function public.digitalio_cv(text,jsonb) from public,anon,authenticated;
grant execute on function public.digitalio_cv(text,jsonb) to authenticated;
