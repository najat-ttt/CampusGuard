import { readQrToken } from './qrTokens.js';

const earthRadius = 6_371_000;
const radians = degrees => degrees * Math.PI / 180;
export function distanceMeters(a, b) {
  const dLat = radians(b.latitude - a.latitude);
  const dLng = radians(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(h));
}
export function validateCoordinates(point, label = 'Location') {
  const { latitude, longitude } = point ?? {};
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    throw new Error(label + ' has invalid coordinates');
  }
}
export class ValidatorFactory {
  static create(policy) { return policy === 'lecture' ? [tokenValidator, subnetValidator] : [tokenValidator, geoValidator, subnetValidator, deviceValidator]; }
}
export const tokenValidator = context => {
  const payload = readQrToken(context.token);
  if (payload.studentId !== context.studentId || payload.sessionId !== context.session.id) throw new Error('ID mismatch');
};
export const geoValidator = context => {
  validateCoordinates(context.session.beacon, 'Session beacon');
  validateCoordinates(context.location, 'Student location');
  const radius = Number(context.session.geofenceRadiusMeters ?? 50);
  if (!Number.isFinite(radius) || radius < 10 || radius > 500) throw new Error('Invalid geofence radius');
  const distance = distanceMeters(context.location, context.session.beacon);
  console.info('[geofence] beacon=' + JSON.stringify(context.session.beacon) + ' student=' + JSON.stringify(context.location) + ' distance=' + distance.toFixed(2) + 'm radius=' + radius + 'm accuracy=' + (Number.isFinite(context.location.accuracy) ? context.location.accuracy + 'm' : 'unknown'));
  if (distance > radius) throw new Error('Geofence violation (' + distance.toFixed(1) + ' m away; allowed ' + radius + ' m)');
};
export const subnetValidator = context => {
  const normalize = value => String(value || '').replace(/^::ffff:/, '');
  if (!context.clientIp || normalize(context.clientIp) !== normalize(context.session.subnetPrefix)) {
    throw new Error('Network address changed after the teacher opened the session');
  }
};
export const deviceValidator = context => {
  if (!context.deviceFingerprint) throw new Error('Device fingerprint required');
};
export class AttendanceVerificationFacade {
  verifyScan(context) {
    for (const validator of ValidatorFactory.create(context.session.mode)) validator(context);
    return { accepted: true };
  }
}
