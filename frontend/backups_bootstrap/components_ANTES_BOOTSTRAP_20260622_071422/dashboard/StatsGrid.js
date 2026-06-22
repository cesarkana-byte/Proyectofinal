function StatsGrid({
  isAdmin,
  isCitizen,
  dashboard,
  usuarios,
  incidencias,
  incidenciasVisibles,
  conteoEstados,
}) {
  return (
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
  );
}

export default StatsGrid;
