import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';

import { DEFAULT_MAP_CENTER, MAP_STYLE } from './mapConfig';
import { FixMapSize } from './mapHelpers';

function SurveillanceMapPanel({ incidenciasConCoordenadas }) {
  const center = incidenciasConCoordenadas.length > 0
    ? [
        Number(incidenciasConCoordenadas[0].latitud),
        Number(incidenciasConCoordenadas[0].longitud),
      ]
    : DEFAULT_MAP_CENTER;

  return (
    <section className="panel">
      <h2>Mapa de zonas de vigilancia</h2>

      <p className="hint">
        Se muestran las incidencias registradas con coordenadas obtenidas desde API externa.
      </p>

      <div className="interactive-map-box" style={MAP_STYLE}>
        <MapContainer
          center={center}
          zoom={13}
          scrollWheelZoom={true}
          className="leaflet-map"
          style={MAP_STYLE}
        >
          <TileLayer
            attribution="&copy; OpenStreetMap"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <FixMapSize />

          {incidenciasConCoordenadas.map((item) => (
            <Marker
              key={item.id_incidencia}
              position={[
                Number(item.latitud),
                Number(item.longitud),
              ]}
            >
              <Popup>
                <strong>{item.descripcion}</strong>
                <br />
                {item.ubicacion}
                <br />
                Estado: {item.estado}
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {incidenciasConCoordenadas.length === 0 && (
        <div className="empty-map">
          Todavía no existen incidencias con coordenadas para mostrar en el mapa.
        </div>
      )}
    </section>
  );
}

export default SurveillanceMapPanel;
