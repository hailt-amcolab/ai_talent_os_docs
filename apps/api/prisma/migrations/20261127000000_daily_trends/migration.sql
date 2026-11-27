-- Morning themes need today's news found by the AI's web search (要件定義書 0.3 §2-4-4 「AI が作るもの」; CR-05 / Q&A No.38,
-- KS 確認16: one search per Japan date, shared by every Talent). New AI task key task.daily_trends; its result lives in
-- ai_task_runs.output (talent_id NULL), read by task.daily_topics (agent_spec/ai-core/AI_RUNTIME_DESIGN.md §3.2). No new table.
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE app_private.ai_task_runs
  DROP CONSTRAINT ai_task_runs_task_key_check,
  ADD CONSTRAINT ai_task_runs_task_key_check CHECK (task_key IN ('task.daily_topics','task.daily_trends'));
COMMIT;
