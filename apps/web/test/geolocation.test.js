import test from 'node:test';
import assert from 'node:assert/strict';
import { getBrowserLocation } from '../src/geolocation.js';

test('uses a mocked browser geolocation provider and requests a fresh high-accuracy point', async () => {
  let receivedOptions;
  const mockGeolocation = {
    getCurrentPosition(success, _failure, options) {
      receivedOptions = options;
      success({ coords: { latitude: 24.3636, longitude: 88.6241, accuracy: 8 } });
    }
  };
  assert.deepEqual(await getBrowserLocation(mockGeolocation), { latitude: 24.3636, longitude: 88.6241, accuracy: 8 });
  assert.deepEqual(receivedOptions, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
});

test('returns a useful error when the browser denies location permission', async () => {
  const mockGeolocation = { getCurrentPosition(_success, failure) { failure({ message: 'User denied Geolocation' }); } };
  await assert.rejects(getBrowserLocation(mockGeolocation), /User denied Geolocation/);
});
