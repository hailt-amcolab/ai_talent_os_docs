-- Audit of the Manager assistant's direct reads through Supabase's official MCP server (agent_spec/ai-core ADR-18,
-- DATABASE_DESIGN §5a; database-design/04 P-27). One row per list_tables/execute_sql call, written by the worker's guardrail
-- before the call is sent (blocked = rejected by the SQL scope check). Append-only. No new DB role: Supabase runs the SQL itself.
BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE TABLE app_private.db_read_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id uuid NOT NULL,
  run_id uuid,
  tool text NOT NULL CHECK (tool IN ('list_tables','execute_sql')),
  sql_text text CHECK (length(sql_text) <= 4000),
  blocked boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_db_read_logs_manager_id FOREIGN KEY (manager_id) REFERENCES public.managers(id) ON DELETE RESTRICT
);
CREATE INDEX idx_db_read_logs_created_at ON app_private.db_read_logs(created_at DESC);
ALTER TABLE app_private.db_read_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.db_read_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON app_private.db_read_logs TO talent_runtime;
CREATE POLICY backend_runtime ON app_private.db_read_logs TO talent_runtime USING (true) WITH CHECK (true);
COMMIT;
