import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  DEFAULT_LOCATION,
  DEFAULT_MAP_CENTER,
} from './components/dashboard/mapConfig';
import RoleFunctionsPanel from './components/dashboard/RoleFunctionsPanel';
import StatsGrid from './components/dashboard/StatsGrid';
import IncidenceFormPanel from './components/dashboard/IncidenceFormPanel';
import SurveillanceMapPanel from './components/dashboard/SurveillanceMapPanel';
import IncidencesTable from './components/dashboard/IncidencesTable';
import UserManagementPanel from './components/dashboard/UserManagementPanel';
import ReportsPanel from './components/dashboard/ReportsPanel';
import PaymentPanel from './components/dashboard/PaymentPanel';

function authHeaders(session) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${session.token}`,
  };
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

      <RoleFunctionsPanel roleInfo={roleInfo} usuario={usuario} />

      <StatsGrid
        isAdmin={isAdmin}
        isCitizen={isCitizen}
        dashboard={dashboard}
        usuarios={usuarios}
        incidencias={incidencias}
        incidenciasVisibles={incidenciasVisibles}
        conteoEstados={conteoEstados}
      />

      <div className="main-grid">
        {(isPolice || isCitizen) && (
          <IncidenceFormPanel
            isCitizen={isCitizen}
            incidenciaForm={incidenciaForm}
            setIncidenciaForm={setIncidenciaForm}
            registerIncidencia={registerIncidencia}
            buscarUbicacion={buscarUbicacion}
            detectarMiUbicacion={detectarMiUbicacion}
            seleccionarUbicacionMapa={seleccionarUbicacionMapa}
            searchingLocation={searchingLocation}
            detectingLocation={detectingLocation}
            mapCenter={mapCenter}
            selectedPosition={selectedPosition}
            locationAccuracy={locationAccuracy}
          />
        )}

        {(isAdmin || isPolice) && (
          <SurveillanceMapPanel
            incidenciasConCoordenadas={incidenciasConCoordenadas}
          />
        )}
      </div>

      <IncidencesTable
        isAdmin={isAdmin}
        isPolice={isPolice}
        isCitizen={isCitizen}
        incidenciasVisibles={incidenciasVisibles}
        policias={policias}
        updateEstado={updateEstado}
        asignarPolicia={asignarPolicia}
        generarReporte={generarReporte}
      />

      <div className="main-grid">
        {isAdmin && <UserManagementPanel usuarios={usuarios} />}

        {(isAdmin || isPolice) && <ReportsPanel reportes={reportes} />}
      </div>

      {isAdmin && (
        <PaymentPanel
          payment={payment}
          createPayment={createPayment}
          confirmPayment={confirmPayment}
        />
      )}
    </section>
  );
}

export default Dashboard;
