import { useCallback, useState } from 'react';

export interface GPSReading {
  latt: number;
  long: number;
  accuracy: number;
  timestamp: number;
}

export function useDeviceLocation() {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastReading, setLastReading] = useState<GPSReading | null>(null);

  const capture = useCallback((): Promise<GPSReading | null> => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setError('GPS geolocation is not supported on this browser or device.');
        resolve(null);
        return;
      }

      setLocating(true);
      setError(null);

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const reading: GPSReading = {
            latt: Number(pos.coords.latitude.toFixed(6)),
            long: Number(pos.coords.longitude.toFixed(6)),
            accuracy: Math.round(pos.coords.accuracy),
            timestamp: pos.timestamp,
          };
          setLastReading(reading);
          setLocating(false);
          setError(null);
          resolve(reading);
        },
        (err) => {
          setLocating(false);
          switch (err.code) {
            case err.PERMISSION_DENIED:
              setError('Location permission denied. Enable GPS access in Android Settings or enter coordinates manually.');
              break;
            case err.POSITION_UNAVAILABLE:
              setError('GPS signal unavailable. Step outdoors or enter coordinates manually.');
              break;
            case err.TIMEOUT:
              setError('GPS lock timed out. Try again or tap the map to place the household pin.');
              break;
            default:
              setError('Unable to read device GPS coordinates.');
          }
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { locating, error, lastReading, capture, clearError };
}
