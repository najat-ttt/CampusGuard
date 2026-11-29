import test from 'node:test';
import assert from 'node:assert/strict';
import { distanceMeters, geoValidator, validateCoordinates } from '../src/attendance/verification.js';

test('Haversine distance distinguishes points inside and outside a 50 metre geofence', () => {
  const beacon = { latitude: 23.7806, longitude: 90.4070 };
  assert.ok(distanceMeters(beacon, { latitude: 23.7806, longitude: 90.4071 }) < 50);
  assert.ok(distanceMeters(beacon, { latitude: 23.7806, longitude: 90.4076 }) > 50);
});

test('geofence accepts instructor and student readings from the same place and prints both', () => {
  const beacon = { latitude: 24.3636, longitude: 88.6241 };
  const student = { latitude: 24.36361, longitude: 88.62411, accuracy: 8 };
  const radius = 50;
  const distance = distanceMeters(beacon, student);
  console.log(`[geofence-test] beacon=${JSON.stringify(beacon)} student=${JSON.stringify(student)} distance=${distance.toFixed(2)}m radius=${radius}m => ${distance <= radius ? 'ACCEPT' : 'REJECT'}`);
  assert.ok(distance <= radius);
  assert.doesNotThrow(() => geoValidator({ location: student, session: { beacon, geofenceRadiusMeters: radius } }));
});

test('geofence rejects coordinates beyond the configured radius with measured distance', () => {
  const beacon = { latitude: 24.3636, longitude: 88.6241 };
  const farLocation = { latitude: 24.3642, longitude: 88.6241 };
  assert.throws(() => geoValidator({ location: farLocation, session: { beacon, geofenceRadiusMeters: 50 } }), /Geofence violation/);
});

test('coordinate validation rejects missing and out-of-range values', () => {
  assert.throws(() => validateCoordinates(null), /invalid coordinates/);
  assert.throws(() => validateCoordinates({ latitude: 91, longitude: 0 }), /invalid coordinates/);
});
