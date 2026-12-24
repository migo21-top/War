create policy "WAR CITY public image reads"
on storage.objects
for select
to public
using (bucket_id = 'war-city-images');

create policy "WAR CITY owner and admins upload"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'war-city-images'
  and (
    (auth.jwt() ->> 'email' = 'migo43911@gmail.com' and auth.jwt() ->> 'email_verified' = 'true')
    or auth.jwt() ->> 'role' = 'admin'
  )
);

create policy "WAR CITY owner and admins update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'war-city-images'
  and (
    (auth.jwt() ->> 'email' = 'migo43911@gmail.com' and auth.jwt() ->> 'email_verified' = 'true')
    or auth.jwt() ->> 'role' = 'admin'
  )
)
with check (
  bucket_id = 'war-city-images'
  and (
    (auth.jwt() ->> 'email' = 'migo43911@gmail.com' and auth.jwt() ->> 'email_verified' = 'true')
    or auth.jwt() ->> 'role' = 'admin'
  )
);

create policy "WAR CITY owner and admins delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'war-city-images'
  and (
    (auth.jwt() ->> 'email' = 'migo43911@gmail.com' and auth.jwt() ->> 'email_verified' = 'true')
    or auth.jwt() ->> 'role' = 'admin'
  )
);
