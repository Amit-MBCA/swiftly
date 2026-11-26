import { decodePolyline, interpolatePath, type LatLng } from '../utils/mapUtils';

export const GOOGLE_MAPS_API_KEY = 'AIzaSyAOiId9RuxateADuVwxPeDfGd3n6B224h8';

export interface RouteResult {
  points: LatLng[];
  distanceKm: number;
  durationMin: number;
}

const routeCache = new Map<string, RouteResult>();

export async function fetchGoogleRoute(
  origin: LatLng,
  destination: LatLng,
): Promise<RouteResult> {
  const cacheKey = `${origin.latitude.toFixed(5)},${origin.longitude.toFixed(5)}->${destination.latitude.toFixed(5)},${destination.longitude.toFixed(5)}`;
  if (routeCache.has(cacheKey)) {
    return routeCache.get(cacheKey)!;
  }

  try {
    const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline',
      },
      body: JSON.stringify({
        origin: { location: { latLng: { latitude: origin.latitude, longitude: origin.longitude } } },
        destination: { location: { latLng: { latitude: destination.latitude, longitude: destination.longitude } } },
        travelMode: 'DRIVE',
      }),
    });

    const data = await response.json();

    if (data?.routes?.[0]?.polyline?.encodedPolyline) {
      const route = data.routes[0];
      const encodedPolyline = route.polyline.encodedPolyline;
      let decodedPoints = decodePolyline(encodedPolyline);

      if (decodedPoints.length > 0) {
        // Pin exact origin & destination
        decodedPoints[0] = origin;
        decodedPoints[decodedPoints.length - 1] = destination;
      } else {
        decodedPoints = [origin, destination];
      }

      // Interpolate for smooth turn-by-turn driver animation
      const smoothPoints = interpolatePath(decodedPoints, 2);

      const distanceKm = route.distanceMeters ? parseFloat((route.distanceMeters / 1000).toFixed(1)) : 0;
      const durationMin = route.duration
        ? Math.ceil(parseInt(route.duration.replace('s', ''), 10) / 60)
        : 0;

      const result: RouteResult = {
        points: smoothPoints,
        distanceKm,
        durationMin,
      };

      routeCache.set(cacheKey, result);
      return result;
    }
  } catch (error) {
    console.warn('Google Routes API fetch error:', error);
  }

  // Fallback if offline
  const fallback = interpolatePath([origin, destination], 30);
  return {
    points: fallback,
    distanceKm: 0,
    durationMin: 0,
  };
}
