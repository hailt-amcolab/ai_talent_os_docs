-- Remove OneDrive entirely (user decision 2026-11-30): Postgres is the only source of agent instructions and profiles,
-- photos/videos live in Supabase Storage, nothing is exported to OneDrive any more.
-- Drops the OneDrive demo tables, the profile export ledger, the OneDrive columns, and the OneDrive outbox/operation kinds.
BEGIN;
SET LOCAL lock_timeout = '5s';

DROP TABLE app_private.tech_demo_onedrive_oauth_states;
DROP TABLE app_private.tech_demo_onedrive_connections;
DROP TABLE app_private.talent_profile_exports;

ALTER TABLE public.talents DROP CONSTRAINT uq_talents_onedrive_folder_id,
  DROP COLUMN onedrive_folder_id, DROP COLUMN onedrive_folder_created_at;

-- Media bytes are only in Supabase Storage: the object path becomes required for new rows.
ALTER TABLE public.media_assets DROP CONSTRAINT chk_media_assets_location,
  DROP CONSTRAINT uq_media_assets_onedrive_item_id, DROP COLUMN onedrive_item_id;
ALTER TABLE public.media_assets ADD CONSTRAINT chk_media_assets_location CHECK (temp_object_path IS NOT NULL) NOT VALID;

-- OneDrive jobs: profile export and media transfer.
DELETE FROM app_private.outbox_events WHERE event_type IN ('talent_profile.export', 'media.transfer');
DELETE FROM app_private.domain_operations o WHERE o.kind = 'media.transfer'
  AND NOT EXISTS (SELECT 1 FROM app_private.outbox_events e WHERE e.operation_id = o.id);
ALTER TABLE app_private.outbox_events DROP CONSTRAINT outbox_events_event_type_check,
  ADD CONSTRAINT outbox_events_event_type_check CHECK (event_type IN ('auth.provision','notification.push','coach.respond','coach.daily_themes','agent.run.requested','ai.task.requested'));
ALTER TABLE app_private.domain_operations DROP CONSTRAINT domain_operations_kind_check,
  ADD CONSTRAINT domain_operations_kind_check CHECK (kind IN ('application.provision','manager.provision','office.provision','talent.notify','coach.respond','coach.daily_themes','agent.run','control.command','ai.task'));

COMMIT;
