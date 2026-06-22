function ReportsPanel({ reportes }) {
  return (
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
  );
}

export default ReportsPanel;
