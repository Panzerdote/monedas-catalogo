-- ============================================================
-- EJECUTA ESTO EN SUPABASE → SQL Editor → Run
-- (Solo una vez, al crear el proyecto)
-- ============================================================

-- 1. Tabla de monedas
create table if not exists monedas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  pais text not null,
  año int not null,
  valor_facial text,
  composicion text,
  estado text not null check (estado in ('repetida','unica','intercambio')),
  conservacion text,
  descripcion text,
  imagenes text[] default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Row Level Security (RLS)
alter table monedas enable row level security;

-- Lectura pública (cualquiera ve el catálogo)
drop policy if exists "lectura publica" on monedas;
create policy "lectura publica" on monedas
  for select using (true);

-- Escritura solo autenticados (admins)
drop policy if exists "escritura autenticados" on monedas;
create policy "escritura autenticados" on monedas
  for all using (auth.role() = 'authenticated');

-- 3. Trigger para updated_at automático
create or replace function update_updated_at_column()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists update_monedas_updated_at on monedas;
create trigger update_monedas_updated_at
before update on monedas for each row execute function update_updated_at_column();

-- 4. Storage Bucket para imágenes
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('monedas', 'monedas', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

-- 5. Policies de Storage
drop policy if exists "public read" on storage.objects;
create policy "public read" on storage.objects
  for select using (bucket_id = 'monedas');

drop policy if exists "auth upload" on storage.objects;
create policy "auth upload" on storage.objects
  for insert with check (bucket_id = 'monedas' and auth.role() = 'authenticated');

drop policy if exists "auth update" on storage.objects;
create policy "auth update" on storage.objects
  for update using (bucket_id = 'monedas' and auth.role() = 'authenticated');

drop policy if exists "auth delete" on storage.objects;
create policy "auth delete" on storage.objects
  for delete using (bucket_id = 'monedas' and auth.role() = 'authenticated');

-- ============================================================
-- VERIFICACIÓN RÁPIDA (ejecuta después):
-- ============================================================
-- select * from monedas limit 5;
-- select * from storage.buckets where id = 'monedas';
-- select * from storage.objects where bucket_id = 'monedas' limit 5;