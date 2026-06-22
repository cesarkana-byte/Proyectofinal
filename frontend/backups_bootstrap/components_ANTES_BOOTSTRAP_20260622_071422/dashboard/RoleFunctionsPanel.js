function RoleFunctionsPanel({ roleInfo, usuario }) {
  return (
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
  );
}

export default RoleFunctionsPanel;
