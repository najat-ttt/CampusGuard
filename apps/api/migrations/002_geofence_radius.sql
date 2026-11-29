ALTER TABLE attendance_sessions
  ADD COLUMN IF NOT EXISTS geofence_radius_meters INTEGER NOT NULL DEFAULT 50
  CHECK (geofence_radius_meters BETWEEN 10 AND 500);
