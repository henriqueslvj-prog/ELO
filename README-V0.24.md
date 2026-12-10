# ELO V0.24 — Cargo e Calendário
1. Execute `supabase/calendario-v0240.sql` no SQL Editor do Supabase (cria `profiles.job_title`, tabela `calendario_eventos`, RLS e permissões do módulo `calendario`).
2. Republique as Edge Functions `report-pdf` e `admin-create-user`.
3. Faça o deploy do front-end (GitHub → Vercel).

- **Cargo**: campo em Usuários (novo/editar). Aparece abaixo do nome na assinatura do PDF; sem cargo, mostra o perfil de acesso.
- **Calendário**: lançamento de férias, folgas, ausências e eventos por pessoa; feriados nacionais (fixos e móveis: Carnaval, Sexta-feira Santa, Páscoa, Corpus Christi) e datas mundiais destacados; alerta de sobreposição de férias.
- Permissões: módulo "Calendário" em Usuários → Permissões.

## Ajustes V0.24.1
- Calendário: layout reorganizado (barra superior, grade mensal, painel lateral); campo **Funcionário** agora é texto livre.
- Demandas: botão ✓ marca/reabre como **Concluída**. Solicitações: botão ✓ marca/reabre como **Realizada** (novo status — rode o SQL atualizado).
