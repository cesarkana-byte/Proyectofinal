function UserManagementPanel({ usuarios }) {
  return (
    <section className="card shadow-sm border-0 mb-4">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-3">
          <div>
            <h2 className="h4 fw-bold mb-1">Administración de usuarios</h2>
            <p className="text-muted mb-0">
              Administra los usuarios registrados y controla los accesos del sistema de seguridad ciudadana.
            </p>
          </div>

          <button
            type="button"
            className="btn btn-primary fw-bold"
            onClick={() => window.location.href = '/admin/api/eusuario/'}
          >
            Gestionar usuarios
          </button>
        </div>

        <div className="row g-3">
          {usuarios.map((u) => (
            <div className="col-12 col-md-6 col-xl-4" key={u.id_usuario}>
              <div className="card h-100 border border-primary-subtle bg-light">
                <div className="card-body">
                  <h3 className="h6 fw-bold mb-2">{u.nombre}</h3>
                  <p className="mb-1 text-secondary">{u.correo}</p>
                  <span className="badge text-bg-primary">{u.rol}</span>
                </div>
              </div>
            </div>
          ))}

          {usuarios.length === 0 && (
            <div className="col-12">
              <div className="alert alert-info mb-0">
                No hay usuarios registrados.
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default UserManagementPanel;
