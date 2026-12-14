/**
 * Geolocation helpers: Haversine road distance (km), ETA calculations,
 * Google Maps navigation URLs, Uber deep-link, and route interpolation for live tow tracking.
 */

const ROAD_FACTOR = 1.22; // Realistic highway/rural road routing factor over straight-line distance

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (Number(deg) * Math.PI) / 180;
  const R = 6371.0;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return Number((R * c * ROAD_FACTOR).toFixed(2));
}

export function estimateDriveMinutes(distanceKm, avgSpeedKmh = 68, weatherSeverity = "CLEAR") {
  const weatherFactor =
    weatherSeverity === "BLIZZARD_BLACK_ICE"
      ? 1.55
      : weatherSeverity === "SNOW_WINDY"
        ? 1.3
        : weatherSeverity === "RAIN_FOG"
          ? 1.15
          : 1.0;
  const effectiveSpeed = Math.max(25, avgSpeedKmh / weatherFactor);
  return Math.max(2, Math.round((Number(distanceKm) / effectiveSpeed) * 60));
}

export function formatArrivalClock(minutesFromNow) {
  const dt = new Date(Date.now() + Math.max(0, Number(minutesFromNow)) * 60000);
  return dt.toLocaleTimeString("en-CA", { hour: "numeric", minute: "2-digit", hour12: true });
}

export function googleMapsPinUrl(lat, lng) {
  return `https://www.google.com/maps?q=${Number(lat).toFixed(5)},${Number(lng).toFixed(5)}`;
}

export function googleMapsDirectionsUrl(fromLat, fromLng, toLat, toLng) {
  return `https://www.google.com/maps/dir/?api=1&origin=${Number(fromLat).toFixed(5)},${Number(fromLng).toFixed(5)}&destination=${Number(toLat).toFixed(5)},${Number(toLng).toFixed(5)}&travelmode=driving`;
}

export function uberRideDeepLink(pickupLat, pickupLng, dropoffLat, dropoffLng, dropoffName = "Safe Shelter / Hotel") {
  const p = new URLSearchParams({
    action: "setPickup",
    "pickup[latitude]": String(Number(pickupLat).toFixed(5)),
    "pickup[longitude]": String(Number(pickupLng).toFixed(5)),
    "dropoff[latitude]": String(Number(dropoffLat).toFixed(5)),
    "dropoff[longitude]": String(Number(dropoffLng).toFixed(5)),
    "dropoff[nickname]": dropoffName,
  });
  return `https://m.uber.com/ul/?${p.toString()}`;
}

export function interpolatePosition(startLat, startLng, endLat, endLng, fraction) {
  const f = Math.max(0, Math.min(1, Number(fraction)));
  return {
    lat: Number((Number(startLat) + (Number(endLat) - Number(startLat)) * f).toFixed(5)),
    lng: Number((Number(startLng) + (Number(endLng) - Number(startLng)) * f).toFixed(5)),
  };
}

export function computeHeadingDeg(fromLat, fromLng, toLat, toLng) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const dLng = toRad(toLng - fromLng);
  const y = Math.sin(dLng) * Math.cos(toRad(toLat));
  const x =
    Math.cos(toRad(fromLat)) * Math.sin(toRad(toLat)) -
    Math.sin(toRad(fromLat)) * Math.cos(toRad(toLat)) * Math.cos(dLng);
  return Math.round((toDeg(Math.atan2(y, x)) + 360) % 360);
}
