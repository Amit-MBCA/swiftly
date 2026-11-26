import { getRhumbLineBearing } from 'geolib';

export interface LatLng {
  latitude: number;
  longitude: number;
}

/**
 * Decodes an encoded Google Maps polyline string into an array of LatLng coordinates.
 */
export function decodePolyline(encoded: string): LatLng[] {
  const points: LatLng[] = [];
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;

  while (index < len) {
    let b: number;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({
      latitude: lat / 1e5,
      longitude: lng / 1e5,
    });
  }
  return points;
}


/**
 * Calculates compass bearing (heading in degrees: 0..360) from start to end coordinate using geolib.
 */
export function calculateBearing(start: LatLng, end: LatLng): number {
  if (start.latitude === end.latitude && start.longitude === end.longitude) {
    return 0;
  }
  return getRhumbLineBearing(
    { latitude: start.latitude, longitude: start.longitude },
    { latitude: end.latitude, longitude: end.longitude },
  );
}

/**
 * Interpolates a set of key waypoints into a dense, smooth path for animation.
 */
export function interpolatePath(waypoints: LatLng[], stepsPerSegment = 25): LatLng[] {
  if (waypoints.length < 2) return waypoints;
  const densePath: LatLng[] = [];

  for (let i = 0; i < waypoints.length - 1; i++) {
    const start = waypoints[i];
    const end = waypoints[i + 1];

    for (let s = 0; s < stepsPerSegment; s++) {
      const fraction = s / stepsPerSegment;
      densePath.push({
        latitude: start.latitude + (end.latitude - start.latitude) * fraction,
        longitude: start.longitude + (end.longitude - start.longitude) * fraction,
      });
    }
  }

  // Include final point
  densePath.push(waypoints[waypoints.length - 1]);
  return densePath;
}

/**
 * Trims a polyline path as driver moves (Rapido style), returning only remaining untravelled points.
 */
export function trimPolyline(
  fullPath: LatLng[],
  currentIndex: number,
  currentPos?: LatLng,
): LatLng[] {
  if (!fullPath || fullPath.length === 0) return [];
  if (currentIndex >= fullPath.length - 1) {
    return [currentPos || fullPath[fullPath.length - 1]];
  }

  const remaining = fullPath.slice(currentIndex);
  if (currentPos) {
    return [currentPos, ...remaining.slice(1)];
  }
  return remaining;
}

/**
 * Computes optimal bounding box region for a set of coordinates.
 */
export function getRegionForCoordinates(points: LatLng[], padding = 1.4) {
  if (!points || points.length === 0) {
    return {
      latitude: 30.7060817,
      longitude: 76.6856152,
      latitudeDelta: 0.04,
      longitudeDelta: 0.04,
    };
  }

  let minLat = points[0].latitude;
  let maxLat = points[0].latitude;
  let minLng = points[0].longitude;
  let maxLng = points[0].longitude;

  for (const p of points) {
    minLat = Math.min(minLat, p.latitude);
    maxLat = Math.max(maxLat, p.latitude);
    minLng = Math.min(minLng, p.longitude);
    maxLng = Math.max(maxLng, p.longitude);
  }

  const midLat = (minLat + maxLat) / 2;
  const midLng = (minLng + maxLng) / 2;
  const latDelta = Math.max((maxLat - minLat) * padding, 0.012);
  const lngDelta = Math.max((maxLng - minLng) * padding, 0.012);

  return {
    latitude: midLat,
    longitude: midLng,
    latitudeDelta: latDelta,
    longitudeDelta: lngDelta,
  };
}

/**
 * Distance between two lat/lng coordinates in kilometers using Haversine formula.
 */
export function getCoordinatesDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Computes remaining road distance along a path from currentIndex to destination.
 */
export function calculateRemainingDistanceKm(path: LatLng[], currentIndex: number): number {
  if (!path || path.length === 0 || currentIndex >= path.length - 1) return 0;
  let totalKm = 0;
  for (let i = currentIndex; i < path.length - 1; i++) {
    totalKm += getCoordinatesDistanceKm(
      path[i].latitude,
      path[i].longitude,
      path[i + 1].latitude,
      path[i + 1].longitude,
    );
  }
  return totalKm;
}

/**
 * Returns dynamic ETA text & distance text when driver is heading to pickup.
 */
export function getPickupEtaAndDistance(
  path: LatLng[],
  currentIndex: number,
): { etaText: string; distanceText: string; remainingKm: number } {
  if (!path || path.length === 0 || currentIndex >= path.length - 1) {
    return {
      etaText: 'Arrived',
      distanceText: '0 m away',
      remainingKm: 0,
    };
  }

  const totalSteps = path.length - 1;
  const remainingKm = calculateRemainingDistanceKm(path, currentIndex);
  const progress = Math.min(Math.max(currentIndex / totalSteps, 0), 1);

  // Format distance text realistically
  let distanceText = '';
  if (remainingKm >= 1.0) {
    distanceText = `${remainingKm.toFixed(1)} km away`;
  } else if (remainingKm >= 0.15) {
    distanceText = `${remainingKm.toFixed(1)} km away`;
  } else {
    const meters = Math.max(20, Math.round((remainingKm * 1000) / 10) * 10);
    distanceText = `${meters} m away`;
  }

  // Initial driver arrival ETA is 3 mins for ~1.2 km approach
  const initialEtaMinutes = 3;
  const remainingMinutesFloat = initialEtaMinutes * (1 - progress);

  let etaText = '';
  if (remainingMinutesFloat > 2.1) {
    etaText = '3 min';
  } else if (remainingMinutesFloat > 1.1) {
    etaText = '2 min';
  } else if (remainingMinutesFloat > 0.35) {
    etaText = '1 min';
  } else {
    etaText = '< 1 min';
  }

  return {
    etaText,
    distanceText,
    remainingKm,
  };
}

/**
 * Returns dynamic ETA text & distance text when trip is in progress (heading to destination).
 */
export function getTripEtaAndDistance(
  path: LatLng[],
  currentIndex: number,
  initialDistanceKm = 6.8,
  initialDurationMin = 12,
): { etaText: string; distanceText: string; remainingKm: number } {
  if (!path || path.length === 0 || currentIndex >= path.length - 1) {
    return {
      etaText: 'Arrived',
      distanceText: '0 km left',
      remainingKm: 0,
    };
  }

  const totalSteps = path.length - 1;
  const progress = Math.min(Math.max(currentIndex / totalSteps, 0), 1);

  const roadRemainingKm = calculateRemainingDistanceKm(path, currentIndex);
  const remainingKm = roadRemainingKm > 0 ? roadRemainingKm : initialDistanceKm * (1 - progress);

  let distanceText = '';
  if (remainingKm >= 1.0) {
    distanceText = `${remainingKm.toFixed(1)} km left`;
  } else {
    const meters = Math.max(50, Math.round((remainingKm * 1000) / 50) * 50);
    distanceText = `${meters} m left`;
  }

  const remainingMinFloat = initialDurationMin * (1 - progress);
  let etaText = '';
  if (remainingMinFloat > 1.0) {
    etaText = `${Math.ceil(remainingMinFloat)} min`;
  } else if (remainingMinFloat > 0.3) {
    etaText = '< 1 min';
  } else {
    etaText = 'Arriving';
  }

  return {
    etaText,
    distanceText,
    remainingKm,
  };
}

