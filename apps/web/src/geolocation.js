export function getBrowserLocation(geolocation = globalThis.navigator?.geolocation) {
  if (!geolocation?.getCurrentPosition) return Promise.reject(new Error('Browser geolocation is unavailable.'));
  return new Promise((resolve, reject) => geolocation.getCurrentPosition(
    position => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy }),
    error => reject(new Error(`Could not read location: ${error.message}`)),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
  ));
}
