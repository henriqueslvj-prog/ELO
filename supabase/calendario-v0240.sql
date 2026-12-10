-- ELO V0.24 — Cargo dos usuários + Calendário (férias da equipe e secretárias). Idempotente.
alter table public.profiles add column if not exists job_title text;
alter table public.profiles drop constraint if exists profiles_job_title_len;
alter table public.profiles add constraint profiles_job_title_len check (job_title is null or char_length(job_title) <= 80);

create table if not exists public.calendario_eventos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'ferias' check (tipo in ('ferias','folga','ausencia','evento')),
  funcionario text check (funcionario is null or char_length(funcionario) <= 120),
  titulo text not null check (char_length(titulo) between 2 and 160),
  data_inicio date not null,
  data_fim date not null,
  status text not null default 'planejada' check (status in ('planejada','aprovada','cancelada')),
  observacoes text,
  created_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendario_datas check (data_fim >= data_inicio)
);
alter table public.calendario_eventos add column if not exists funcionario text;
create index if not exists calendario_eventos_periodo on public.calendario_eventos (data_inicio, data_fim);
alter table public.calendario_eventos enable row level security;

drop policy if exists cal_select on public.calendario_eventos;
drop policy if exists cal_insert on public.calendario_eventos;
drop policy if exists cal_update on public.calendario_eventos;
drop policy if exists cal_delete on public.calendario_eventos;
create policy cal_select on public.calendario_eventos for select to authenticated using (public.has_permission('calendario','view'));
create policy cal_insert on public.calendario_eventos for insert to authenticated with check (public.has_permission('calendario','create'));
create policy cal_update on public.calendario_eventos for update to authenticated using (public.has_permission('calendario','edit')) with check (public.has_permission('calendario','edit'));
create policy cal_delete on public.calendario_eventos for delete to authenticated using (public.has_permission('calendario','delete'));

-- Política restritiva de sessão válida (mesmo padrão da V0.22), se a função existir.
do $$ begin
  if exists (select 1 from pg_proc where proname='elo_session_ok') then
    drop policy if exists elo_sessao_valida on public.calendario_eventos;
    create policy elo_sessao_valida on public.calendario_eventos as restrictive for all to authenticated using (public.elo_session_ok()) with check (public.elo_session_ok());
  end if;
end $$;

-- Permissões iniciais: todos podem ver; administradores e gestores gerenciam.
insert into public.user_permissions (user_id, module, can_view, can_create, can_edit, can_delete)
select p.id, 'calendario', true, p.role in ('administrador','gestor'), p.role in ('administrador','gestor'), p.role in ('administrador','gestor')
from public.profiles p
where not exists (select 1 from public.user_permissions u where u.user_id=p.id and u.module='calendario');

-- Solicitações: novo status 'realizada' (marcar como realizada). Demandas já possuem 'concluida'.
alter table public.solicitacoes drop constraint if exists solicitacoes_status_check;
alter table public.solicitacoes add constraint solicitacoes_status_check
  check (status in ('nova','em_analise','aprovada','recusada','demanda_gerada','realizada'));
