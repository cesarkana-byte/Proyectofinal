function IncidencesTable({
  isAdmin,
  isPolice,
  isCitizen,
  incidenciasVisibles,
  policias,
  updateEstado,
  asignarPolicia,
  generarReporte,
}) {
  return (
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
  );
}

export default IncidencesTable;
