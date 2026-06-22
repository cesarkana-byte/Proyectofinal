function ReportsPanel({ reportes }) {
  return (
    <section className="card shadow-sm border-0 mb-4">
      <div className="card-body">
        <h2 className="h4 fw-bold mb-1">Reportes de seguridad</h2>
        <p className="text-muted mb-4">
          Resumen de incidencias registradas, estados de atención y actividad del sistema.
        </p>

        <div className="row g-3">
          {reportes.map((r) => (
            <div className="col-12 col-lg-6 col-xxl-4" key={r.id_reporte}>
              <div className="card h-100 border border-primary-subtle">
                <div className="card-body d-flex flex-column">
                  <h3 className="h6 fw-bold mb-1">Reporte #{r.id_reporte}</h3>
                  <small className="text-muted mb-3">
                    {new Date(r.fecha_generacion).toLocaleString()}
                  </small>

                  <pre className="report-detail-box flex-grow-1 mb-0">
                    {r.detalle}
                  </pre>
                </div>
              </div>
            </div>
          ))}

          {reportes.length === 0 && (
            <div className="col-12">
              <div className="alert alert-info mb-0">
                Aún no se generaron reportes.
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default ReportsPanel;
