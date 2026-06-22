import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export const DEFAULT_MAP_CENTER = [-16.398866, -71.536961];

export const DEFAULT_LOCATION = {
  descripcion: '',
  ubicacion: 'Plaza de Armas de Arequipa',
  latitud: '-16.398866',
  longitud: '-71.536961',
};

export const MAP_STYLE = {
  height: '380px',
  width: '100%',
  minHeight: '380px',
};
