import { Router } from 'express';
import { createQrToken } from '../attendance/qrTokens.js';
import { pool } from '../db/pool.js';
import { requireAuth } from '../auth/requireAuth.js';

export const sessionRouter = Router();

sessionRouter.post('/', requireAuth('teacher'), async (req, res, next) => {
  try {
    const { courseId, mode = 'lab', latitude, longitude, geofenceRadiusMeters = Number(process.env.GEOFENCE_RADIUS_METERS ?? 50) } = req.body;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      return res.status(400).json({ error: 'Valid latitude and longitude are required.' });
    }
    if (!Number.isInteger(geofenceRadiusMeters) || geofenceRadiusMeters < 10 || geofenceRadiusMeters > 500) {
      return res.status(400).json({ error: 'Geofence radius must be between 10 and 500 metres.' });
    }

    const { rows: [course] } = await pool.query(
      'SELECT id FROM courses WHERE instructor_id = $2 AND (course_code = $1 OR id::text = $1) LIMIT 1',
      [courseId, req.user.sub]
    );
    if (!course) return res.status(404).json({ error: 'Course not found for this teacher.' });

    const clientIp = String(req.ip || req.socket.remoteAddress || '').replace(/^::ffff:/, '');
    if (!clientIp) return res.status(400).json({ error: 'Could not determine the client network address.' });
    const allowedCidr = clientIp + (clientIp.includes(':') ? '/128' : '/32');

    const { rows: [session] } = await pool.query(
      "INSERT INTO attendance_sessions(course_id,opened_by,mode,beacon_location,allowed_cidr,geofence_radius_meters,expires_at) VALUES($1,$2,$3,ST_SetSRID(ST_MakePoint($4,$5),4326)::geography,$6,$7,now()+interval '120 seconds') RETURNING id,course_id,mode,ST_Y(beacon_location::geometry) AS latitude,ST_X(beacon_location::geometry) AS longitude,geofence_radius_meters,expires_at",
      [course.id, req.user.sub, mode, longitude, latitude, allowedCidr, geofenceRadiusMeters]
    );
    res.status(201).json(session);
  } catch (error) {
    next(error);
  }
});

sessionRouter.post('/:sessionId/tokens', requireAuth('teacher'), async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { rows: students } = await pool.query(
      'SELECT student_id FROM enrollments WHERE course_id = (SELECT course_id FROM attendance_sessions WHERE id = $1)',
      [sessionId]
    );
    const expiresAt = new Date(Date.now() + 120_000);
    const tokens = students.map(({ student_id }) => ({
      studentId: student_id,
      token: createQrToken({ sessionId, studentId: student_id })
    }));
    await Promise.all(tokens.map(({ studentId, token }) => pool.query(
      "INSERT INTO attendance_tokens (session_id, student_id, token_hash, expires_at) VALUES ($1,$2,encode(digest($3,'sha256'),'hex'),$4) ON CONFLICT (session_id,student_id) DO UPDATE SET token_hash=EXCLUDED.token_hash, expires_at=EXCLUDED.expires_at, consumed_at=NULL",
      [sessionId, studentId, token, expiresAt]
    )));
    res.status(201).json({ expiresAt, tokens });
  } catch (error) {
    next(error);
  }
});
