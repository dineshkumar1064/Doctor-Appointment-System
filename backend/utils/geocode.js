// Converts a doctor's plain-text city/area into { lat, lng } using OpenStreetMap's
// free Nominatim geocoding service - no API key needed, which is why this is the
// default instead of Google Geocoding. This is the ONLY place that talks to an
// external location service; doctors themselves only ever fill in plain text
// fields, never a map.
//
// Nominatim's usage policy (https://operations.osmfoundation.org/policies/nominatim/)
// requires a descriptive User-Agent and asks for max ~1 request/second, which is
// comfortably within what this app needs (geocoding only runs when a doctor first
// registers or changes their city/area, not on every page load).
//
// This function NEVER throws - geocoding is a nice-to-have for "near me" search,
// not something that should ever block a doctor registration or profile save.

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const TIMEOUT_MS = 6000;

const geocodeCityArea = async (city, area) => {
  if (!city || !city.trim()) return null;

  const query = [area, city].filter(Boolean).join(', ');
  const params = new URLSearchParams({ q: query, format: 'json', limit: '1' });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
      headers: {
        // Nominatim requires a real, descriptive User-Agent identifying the app.
        'User-Agent': 'MediBook-AppointmentPlatform/1.0 (contact: admin@platform.local)',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      console.warn(`[geocode] Nominatim returned ${response.status} for "${query}"`);
      return null;
    }

    const results = await response.json();
    if (!Array.isArray(results) || results.length === 0) {
      console.warn(`[geocode] No match found for "${query}"`);
      return null;
    }

    const lat = parseFloat(results[0].lat);
    const lng = parseFloat(results[0].lon);
    if (isNaN(lat) || isNaN(lng)) return null;

    return { lat, lng };
  } catch (err) {
    console.warn(`[geocode] Failed to geocode "${query}":`, err.message);
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

module.exports = { geocodeCityArea };
