function UserManagementPanel({ usuarios }) {
  return (
    <section className="panel">
      <h2>Gestión de usuarios</h2>
      <p className="hint">
        Función exclusiva del Administrador según el diagrama del sistema.
      </p>

      <div className="manage-users-action">
        <button
          type="button"
          className="primary-button manage-users-button"
          onClick={() => window.location.href = '/admin/api/eusuario/'}
        >
          Gestionar usuarios
        </button>
      </div>

      <div className="cards-list">
        {usuarios.map((u) => (
          <div className="mini-card" key={u.id_usuario}>
            <strong>{u.nombre}</strong>
            <span>{u.correo}</span>
            <em>{u.rol}</em>
          </div>
        ))}
      </div>
    </section>
  );
}

export default UserManagementPanel;
