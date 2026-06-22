import { useCallback, useEffect, useMemo, useState } from 'react';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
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

const DEFAULT_MAP_CENTER = [-16.398866, -71.536961];

const DEFAULT_LOCATION = {
  descripcion: '',
  ubicacion: 'Plaza de Armas de Arequipa',
  latitud: '-16.398866',
  longitud: '-71.536961',
};

const MAP_STYLE = {
  height: '380px',
  width: '100%',
  minHeight: '380px',
};

function authHeaders(session) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${session.token}`,
  };
}

function ChangeMapCenter({ position }) {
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

function FixMapSize() {
  const map = useMap();

  useEffect(() => {
    setTimeout(() => {
      map.invalidateSize();
    }, 300);
  }, [map]);

  return null;
}

function MapClickSelector({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });

  return null;
}

function Dashboard({ apiUrl, session, onLogout }) {
  const [dashboard, setDashboard] = useState(null);
  const [incidencias, setIncidencias] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [reportes, setReportes] = useState([]);
  const [message, setMessage] = useState('');
  const [incidenciaForm, setIncidenciaForm] = useState(DEFAULT_LOCATION);
  const [payment, setPayment] = useState(null);
  const [mapCenter, setMapCenter] = useState(DEFAULT_MAP_CENTER);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationAccuracy, setLocationAccuracy] = useState(null);

  const usuario = session.usuario;

  const isAdmin = usuario.rol === 'ADMINISTRADOR';
  const isPolice = usuario.rol === 'POLICIA';
  const isCitizen = usuario.rol === 'CIUDADANO';

  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(`${apiUrl}${path}`, {
      ...options,
      headers: {
        ...authHeaders(session),
        ...(options.headers || {}),
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Ocurrió un error');
    }

    return data;
  }, [apiUrl, session]);

  const loadData = useCallback(async () => {
    try {
      const [dash, incs, reps] = await Promise.all([
        request('/dashboard/'),
        request('/incidencias/'),
        request('/reportes/'),
      ]);

      setDashboard(dash);
      setIncidencias(incs);
      setReportes(reps);

      if (isAdmin) {
        setUsuarios(await request('/users/'));
      }
    } catch (error) {
      setMessage(error.message);
    }
  }, [request, isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const policias = useMemo(() => {
    return usuarios.filter((u) => u.rol === 'POLICIA');
  }, [usuarios]);

  const incidenciasVisibles = useMemo(() => {
    if (isAdmin) {
      return incidencias;
    }

    if (isPolice) {
      return incidencias;
    }

    if (isCitizen) {
      return incidencias.filter((item) => {
        return (
          item.usuario_nombre === usuario.nombre ||
          item.usuario_correo === usuario.correo ||
          item.usuario === usuario.id_usuario ||
          item.usuario_id === usuario.id_usuario
        );
      });
    }

    return incidencias;
  }, [incidencias, isAdmin, isPolice, isCitizen, usuario]);

  const incidenciasConCoordenadas = useMemo(() => {
    return incidenciasVisibles.filter((item) => item.latitud && item.longitud);
  }, [incidenciasVisibles]);

  const conteoEstados = useMemo(() => {
    return incidenciasVisibles.reduce(
      (acc, item) => {
        acc[item.estado] = (acc[item.estado] || 0) + 1;
        return acc;
      },
      {
        PENDIENTE: 0,
        EN_ATENCION: 0,
        ATENDIDA: 0,
        DESCARTADA: 0,
      }
    );
  }, [incidenciasVisibles]);

  const selectedPosition = useMemo(() => {
    if (incidenciaForm.latitud && incidenciaForm.longitud) {
      return [
        Number(incidenciaForm.latitud),
        Number(incidenciaForm.longitud),
      ];
    }

    return DEFAULT_MAP_CENTER;
  }, [incidenciaForm.latitud, incidenciaForm.longitud]);

  const roleInfo = useMemo(() => {
    if (isAdmin) {
      return {
        titulo: 'Panel del Administrador',
        descripcion: 'Gestiona usuarios, asigna policías, genera reportes y visualiza las zonas de vigilancia.',
        funciones: [
          'Gestionar usuarios del sistema',
          'Asignar policías a incidencias',
          'Generar reportes de seguridad',
          'Visualizar zonas de vigilancia',
          'Usar módulo de pago desacoplado',
        ],
      };
    }

    if (isPolice) {
      return {
        titulo: 'Panel del Policía',
        descripcion: 'Registra incidencias, consulta alertas y actualiza el estado de atención.',
        funciones: [
          'Registrar incidencias o emergencias',
          'Consultar alertas registradas',
          'Actualizar estado de emergencia',
          'Visualizar zonas de vigilancia',
        ],
      };
    }

    return {
      titulo: 'Panel del Ciudadano',
      descripcion: 'Registra reportes ciudadanos y consulta el estado de sus incidencias.',
      funciones: [
        'Registrar reporte ciudadano',
        'Seleccionar ubicación exacta',
        'Consultar estado de sus reportes',
      ],
    };
  }, [isAdmin, isPolice]);

  const buscarUbicacion = async () => {
    if (!incidenciaForm.ubicacion.trim()) {
      setMessage('Primero escribe una ubicación para buscar.');
      return;
    }

    setMessage('');
    setSearchingLocation(true);

    try {
      const textoBusqueda = incidenciaForm.ubicacion.trim();
      const query = encodeURIComponent(textoBusqueda);

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?` +
          `format=json` +
          `&q=${query}` +
          `&countrycodes=pe` +
          `&limit=5` +
          `&addressdetails=1` +
          `&bounded=1` +
          `&viewbox=-71.7000,-16.2500,-71.3500,-16.5500`
      );

      const data = await response.json();

      if (!Array.isArray(data) || !data.length) {
        setMessage('No se encontró la ubicación. Escribe una referencia más exacta, por ejemplo: calle, avenida, distrito y Arequipa.');
        return;
      }

      const mejorResultado = data[0];

      const lat = Number(mejorResultado.lat);
      const lon = Number(mejorResultado.lon);

      setIncidenciaForm({
        ...incidenciaForm,
        ubicacion: mejorResultado.display_name || textoBusqueda,
        latitud: lat.toFixed(6),
        longitud: lon.toFixed(6),
      });

      setLocationAccuracy(null);
      setMapCenter([lat, lon]);

      setMessage('Ubicación encontrada. Si no es exacta, haz clic manualmente en el mapa para corregir el punto.');
    } catch (error) {
      setMessage('No se pudo consultar la API externa de ubicación.');
    } finally {
      setSearchingLocation(false);
    }
  };

  const detectarMiUbicacion = () => {
    setMessage('');

    if (!navigator.geolocation) {
      setMessage('Tu navegador no permite geolocalización.');
      return;
    }

    setDetectingLocation(true);
    setLocationAccuracy(null);

    let bestPosition = null;
    let watchId = null;
    let finished = false;

    const finishLocation = async () => {
      if (finished) return;
      finished = true;

      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }

      if (!bestPosition) {
        setMessage('No se pudo obtener tu ubicación. Revisa permisos del navegador y ubicación de Windows.');
        setDetectingLocation(false);
        return;
      }

      const lat = bestPosition.coords.latitude;
      const lng = bestPosition.coords.longitude;
      const accuracy = bestPosition.coords.accuracy;

      const latFixed = lat.toFixed(6);
      const lngFixed = lng.toFixed(6);

      setLocationAccuracy(accuracy);

      setIncidenciaForm((prev) => ({
        ...prev,
        latitud: latFixed,
        longitud: lngFixed,
        ubicacion: `Mi ubicación actual (${latFixed}, ${lngFixed})`,
      }));

      setMapCenter([lat, lng]);

      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latFixed}&lon=${lngFixed}`
        );

        const data = await response.json();

        if (data?.display_name) {
          setIncidenciaForm((prev) => ({
            ...prev,
            ubicacion: data.display_name,
          }));
        }

        if (accuracy <= 30) {
          setMessage(`Ubicación detectada con buena precisión: ${Math.round(accuracy)} metros.`);
        } else if (accuracy <= 100) {
          setMessage(`Ubicación detectada con precisión media: ${Math.round(accuracy)} metros. Si no es exacta, corrige haciendo clic en el mapa.`);
        } else {
          setMessage(`Ubicación aproximada: ${Math.round(accuracy)} metros. En PC puede fallar; corrige el punto haciendo clic en el mapa.`);
        }
      } catch (error) {
        setMessage(`Ubicación detectada, pero no se pudo obtener la dirección. Precisión: ${Math.round(accuracy)} metros.`);
      } finally {
        setDetectingLocation(false);
      }
    };

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        if (!bestPosition || position.coords.accuracy < bestPosition.coords.accuracy) {
          bestPosition = position;
        }

        if (position.coords.accuracy <= 30) {
          finishLocation();
        }
      },
      (error) => {
        let errorMessage = 'No se pudo detectar tu ubicación.';

        if (error.code === 1) {
          errorMessage = 'Permiso de ubicación denegado. Activa Ubicación en el navegador.';
        }

        if (error.code === 2) {
          errorMessage = 'Ubicación no disponible. Activa la ubicación de Windows o prueba desde celular.';
        }

        if (error.code === 3) {
          errorMessage = 'La detección tardó demasiado. Intenta otra vez.';
        }

        setMessage(errorMessage);
        setDetectingLocation(false);

        if (watchId !== null) {
          navigator.geolocation.clearWatch(watchId);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );

    setTimeout(() => {
      finishLocation();
    }, 8000);
  };

  const seleccionarUbicacionMapa = async (lat, lng) => {
    setMessage('');

    const latFixed = lat.toFixed(6);
    const lngFixed = lng.toFixed(6);

    setLocationAccuracy(null);

    setIncidenciaForm({
      ...incidenciaForm,
      latitud: latFixed,
      longitud: lngFixed,
      ubicacion: `Ubicación seleccionada en mapa (${latFixed}, ${lngFixed})`,
    });

    setMapCenter([lat, lng]);

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latFixed}&lon=${lngFixed}`
      );

      const data = await response.json();

      if (data?.display_name) {
        setIncidenciaForm((prev) => ({
          ...prev,
          ubicacion: data.display_name,
        }));
      }
    } catch (error) {
      setMessage('Se seleccionó la ubicación, pero no se pudo obtener el nombre exacto.');
    }
  };

  const registerIncidencia = async (e) => {
    e.preventDefault();
    setMessage('');

    try {
      const data = await request('/incidencias/', {
        method: 'POST',
        body: JSON.stringify(incidenciaForm),
      });

      setMessage(
        `${isCitizen ? 'Reporte ciudadano registrado' : 'Incidencia registrada'}. API externa usada: ${
          data.api_externa?.provider || 'OpenStreetMap / Nominatim'
        }`
      );

      setIncidenciaForm(DEFAULT_LOCATION);
      setMapCenter(DEFAULT_MAP_CENTER);
      setLocationAccuracy(null);

      loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const updateEstado = async (id, estado) => {
    setMessage('');

    try {
      await request(`/incidencias/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify({ estado }),
      });

      setMessage('Estado actualizado correctamente');
      loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const asignarPolicia = async (id, policiaId) => {
    setMessage('');

    try {
      await request(`/incidencias/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify({ policia_asignado: policiaId }),
      });

      setMessage('Policía asignado correctamente');
      loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const generarReporte = async () => {
    setMessage('');

    try {
      await request('/reportes/', {
        method: 'POST',
        body: JSON.stringify({}),
      });

      setMessage('Reporte generado correctamente');
      loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const createPayment = async () => {
    setMessage('');

    const payerEmail = window.prompt('Ingresa un correo real para realizar el pago con Flow:');

    if (!payerEmail || !payerEmail.includes('@') || !payerEmail.includes('.')) {
      setMessage('Debes ingresar un correo real para continuar con el pago.');
      return;
    }

    try {
      const data = await request('/payments/create-session/', {
        method: 'POST',
        body: JSON.stringify({
          amount: 1,
          concepto: 'Mantenimiento de página',
          payer_email: payerEmail.trim(),
        }),
      });

      setPayment(data);

      if (data.checkout_url) {
        setMessage('Redirigiendo a Flow para realizar el pago...');
        window.location.href = data.checkout_url;
        return;
      }

      setMessage('Flow creó el pago, pero no devolvió enlace de pago.');
    } catch (error) {
      setMessage(error.message);
    }
  };

  const confirmPayment = async () => {
    setMessage('La confirmación del pago la realiza Flow automáticamente.');
  };

  return (
    <section className="dashboard-page">
      <header className="topbar">
        <div>
          <span className="badge">{roleInfo.titulo}</span>
          <h1>Seguridad Ciudadana Arequipa</h1>
          <p>{usuario.nombre} · {usuario.rol}</p>
        </div>

        <button className="ghost-button light" onClick={onLogout}>
          Cerrar sesión
        </button>
      </header>

      {message && <div className="info-box">{message}</div>}

      <section className="panel">
        <h2>Funciones del usuario</h2>
        <p className="hint">{roleInfo.descripcion}</p>

        <div className="cards-list">
          {roleInfo.funciones.map((funcion) => (
            <div className="mini-card" key={funcion}>
              <strong>{funcion}</strong>
              <span>Función habilitada según el rol {usuario.rol}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="stats-grid">
        {isAdmin && (
          <div className="stat-card">
            <span>Usuarios</span>
            <strong>{dashboard?.totales?.usuarios ?? usuarios.length}</strong>
          </div>
        )}

        <div className="stat-card">
          <span>{isCitizen ? 'Mis reportes' : 'Incidencias'}</span>
          <strong>{isAdmin ? dashboard?.totales?.incidencias ?? incidencias.length : incidenciasVisibles.length}</strong>
        </div>

        <div className="stat-card">
          <span>Pendientes</span>
          <strong>{isAdmin ? dashboard?.por_estado?.PENDIENTE ?? conteoEstados.PENDIENTE : conteoEstados.PENDIENTE}</strong>
        </div>

        <div className="stat-card">
          <span>En atención</span>
          <strong>{isAdmin ? dashboard?.por_estado?.EN_ATENCION ?? conteoEstados.EN_ATENCION : conteoEstados.EN_ATENCION}</strong>
        </div>

        <div className="stat-card">
          <span>Atendidas</span>
          <strong>{isAdmin ? dashboard?.por_estado?.ATENDIDA ?? conteoEstados.ATENDIDA : conteoEstados.ATENDIDA}</strong>
        </div>
      </div>

      <div className="main-grid">
        {(isPolice || isCitizen) && (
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
        )}

        {(isAdmin || isPolice) && (
          <section className="panel">
            <h2>Mapa de zonas de vigilancia</h2>

            <p className="hint">
              Se muestran las incidencias registradas con coordenadas obtenidas desde API externa.
            </p>

            <div className="interactive-map-box" style={MAP_STYLE}>
              <MapContainer
                center={
                  incidenciasConCoordenadas.length > 0
                    ? [
                        Number(incidenciasConCoordenadas[0].latitud),
                        Number(incidenciasConCoordenadas[0].longitud),
                      ]
                    : DEFAULT_MAP_CENTER
                }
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
        )}
      </div>

      <section className="panel">
        <div className="section-title">
          <h2>
            {isAdmin && 'Incidencias y alertas del sistema'}
            {isPolice && 'Alertas e incidencias policiales'}
            {isCitizen && 'Estado de mis reportes'}
          </h2>

          {isAdmin && (
            <button className="primary-button compact" onClick={generarReporte}>
              Generar reporte
            </button>
          )}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Descripción</th>
                <th>Ubicación</th>
                <th>Coordenadas</th>
                <th>Estado</th>
                <th>Usuario</th>
                <th>Policía</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {incidenciasVisibles.map((item) => (
                <tr key={item.id_incidencia}>
                  <td>{item.id_incidencia}</td>
                  <td>{item.descripcion}</td>
                  <td>{item.ubicacion}</td>
                  <td>
                    {item.latitud && item.longitud
                      ? `${item.latitud}, ${item.longitud}`
                      : 'Sin coordenadas'}
                  </td>
                  <td>
                    <span className={`status ${item.estado}`}>
                      {item.estado}
                    </span>
                  </td>
                  <td>{item.usuario_nombre}</td>
                  <td>{item.policia_nombre || 'Sin asignar'}</td>
                  <td>
                    {(isAdmin || isPolice) && (
                      <select
                        value={item.estado}
                        onChange={(e) =>
                          updateEstado(item.id_incidencia, e.target.value)
                        }
                      >
                        <option value="PENDIENTE">PENDIENTE</option>
                        <option value="EN_ATENCION">EN_ATENCION</option>
                        <option value="ATENDIDA">ATENDIDA</option>
                        <option value="DESCARTADA">DESCARTADA</option>
                      </select>
                    )}

                    {isAdmin && (
                      <select
                        value={item.policia_asignado || ''}
                        onChange={(e) =>
                          asignarPolicia(item.id_incidencia, e.target.value)
                        }
                      >
                        <option value="">Asignar policía</option>

                        {policias.map((p) => (
                          <option key={p.id_usuario} value={p.id_usuario}>
                            {p.nombre}
                          </option>
                        ))}
                      </select>
                    )}

                    {isCitizen && <span>Solo consulta de estado</span>}
                  </td>
                </tr>
              ))}

              {incidenciasVisibles.length === 0 && (
                <tr>
                  <td colSpan="8">
                    No hay registros disponibles para este usuario.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="main-grid">
        {isAdmin && (
          <section className="panel">
            <h2>Gestión de usuarios</h2>
            <p className="hint">
              Función exclusiva del Administrador según el diagrama del sistema.
            </p>

            <div className="cards-list">
              
          <div className="manage-users-action">
            <button
              type="button"
              className="primary-button manage-users-button"
              onClick={() => window.location.href = '/admin/api/eusuario/'}
            >
              Gestionar usuarios
            </button>
          </div>

{usuarios.map((u) => (
                <div className="mini-card" key={u.id_usuario}>
                  <strong>{u.nombre}</strong>
                  <span>{u.correo}</span>
                  <em>{u.rol}</em>
                </div>
              ))}
            </div>
          </section>
        )}

        {(isAdmin || isPolice) && (
          <section className="panel reports-section">
            <h2>Reportes generados</h2>
            <p className="hint">
              Consulta de reportes de seguridad para control y seguimiento.
            </p>

            <div className="cards-list">
              {reportes.map((r) => (
                <div className="mini-card" key={r.id_reporte}>
                  <strong>Reporte #{r.id_reporte}</strong>
                  <span>{new Date(r.fecha_generacion).toLocaleString()}</span>
                  <p>{r.detalle}</p>
                </div>
              ))}

              {reportes.length === 0 && (
                <div className="mini-card">
                  <strong>Sin reportes</strong>
                  <span>Aún no se generaron reportes.</span>
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {isAdmin && (
        <section className="panel payment-panel">
          <h2>Pasarela de pago Flow</h2>

          <p>
            Pago real mediante Flow para mantenimiento de la página. No altera las tablas EUsuario,
            EIncidencia ni EReporte.
          </p>

          <button className="primary-button" onClick={createPayment}>
            Pagar mantenimiento S/ 1
          </button>

          {payment && (
            <div className="payment-box">
              <p>
                <strong>Proveedor:</strong> {payment.provider}
              </p>

              <p>
                <strong>Sesión:</strong> {payment.session_id}
              </p>

              <p>
                <strong>Estado:</strong> {payment.status}
              </p>

              {payment.status === 'created' && (
                <button className="ghost-button" onClick={confirmPayment}>
                  Confirmar pago
                </button>
              )}
            </div>
          )}
        </section>
      )}
    </section>
  );
}

export default Dashboard;