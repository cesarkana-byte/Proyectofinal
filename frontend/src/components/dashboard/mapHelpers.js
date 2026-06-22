import { useEffect } from 'react';
import { useMap, useMapEvents } from 'react-leaflet';

export function ChangeMapCenter({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.setView(position, 16);
      setTimeout(() => {
        map.invalidateSize();
      }, 200);
    }
  }, [position, map]);

  return null;
}

export function FixMapSize() {
  const map = useMap();

  useEffect(() => {
    setTimeout(() => {
      map.invalidateSize();
    }, 300);
  }, [map]);

  return null;
}

export function MapClickSelector({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });

  return null;
}
