import { Circle, MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';

import { MAP_STYLE } from './mapConfig';
import { ChangeMapCenter, FixMapSize, MapClickSelector } from './mapHelpers';

function IncidenceFormPanel({
  isCitizen,
  incidenciaForm,
  setIncidenciaForm,
  registerIncidencia,
  buscarUbicacion,
  detectarMiUbicacion,
  seleccionarUbicacionMapa,
  searchingLocation,
  detectingLocation,
  mapCenter,
  selectedPosition,
  locationAccuracy,
}) {
  return (
    <section className="panel">
      <h2>{isCitizen ? 'Registrar reporte ciudadano' : 'Registrar incidencia policial'}</h2>

      <form onSubmit={registerIncidencia} className="form-grid">
        <label>Descripción</label>
        <textarea
          value={incidenciaForm.descripcion}
          onChange={(e) =>
            setIncidenciaForm({
              ...incidenciaForm,
              descripcion: e.target.value,
            })
          }
          placeholder={isCitizen ? 'Describe el incidente que deseas reportar' : 'Describe la incidencia o emergencia'}
          required
        />

        <label>Ubicación</label>

        <div className="location-search-row">
          <input
            value={incidenciaForm.ubicacion}
            onChange={(e) =>
              setIncidenciaForm({
                ...incidenciaForm,
                ubicacion: e.target.value,
              })
            }
            placeholder="Ejemplo: Av. Ejército, Arequipa"
            required
          />

          <button
            type="button"
            className="ghost-button no-margin"
            onClick={buscarUbicacion}
            disabled={searchingLocation}
          >
            {searchingLocation ? 'Buscando...' : 'Buscar'}
          </button>

          <button
            type="button"
            className="ghost-button no-margin"
            onClick={detectarMiUbicacion}
            disabled={detectingLocation}
          >
            {detectingLocation ? 'Detectando...' : 'Mi ubicación'}
          </button>
        </div>

        <div className="map-help-box">
          Puedes escribir una dirección, usar Mi ubicación, o hacer clic directamente en el mapa para seleccionar el punto exacto.
        </div>

        <div className="interactive-map-box" style={MAP_STYLE}>
          <MapContainer
            center={mapCenter}
            zoom={15}
            scrollWheelZoom={true}
            className="leaflet-map"
            style={MAP_STYLE}
          >
            <TileLayer
              attribution="&copy; OpenStreetMap"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <FixMapSize />
            <ChangeMapCenter position={mapCenter} />
            <MapClickSelector onSelect={seleccionarUbicacionMapa} />

            <Marker position={selectedPosition}>
              <Popup>
                Ubicación seleccionada para la incidencia.
              </Popup>
            </Marker>

            {locationAccuracy && (
              <Circle
                center={selectedPosition}
                radius={locationAccuracy}
              />
            )}
          </MapContainer>
        </div>

        <div className="coords-grid">
          <div>
            <label>Latitud</label>
            <input
              value={incidenciaForm.latitud}
              placeholder="Latitud"
              readOnly
            />
          </div>

          <div>
            <label>Longitud</label>
            <input
              value={incidenciaForm.longitud}
              placeholder="Longitud"
              readOnly
            />
          </div>
        </div>

        <button className="primary-button">
          {isCitizen ? 'Guardar reporte ciudadano' : 'Guardar incidencia policial'}
        </button>
      </form>
    </section>
  );
}

export default IncidenceFormPanel;
