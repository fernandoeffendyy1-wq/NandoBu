alter table public.financial_tasks drop constraint if exists financial_tasks_status_check;

alter table public.financial_tasks
  add constraint financial_tasks_status_check
  check (status = any (array[
    'todo'::text,
    'backlog'::text,
    'in_progress'::text,
    'validate'::text,
    'done'::text,
    'complete'::text
  ]));
