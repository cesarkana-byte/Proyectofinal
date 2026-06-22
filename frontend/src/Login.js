import { useState } from 'react';

function Login({ apiUrl, onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    nombre: '',
    correo: 'admin@seguridad.pe',
    password: '123456',
    rol: 'ADMINISTRADOR',
  });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const url = mode === 'login' ? `${apiUrl}/login/` : `${apiUrl}/register/`;
      const body = mode === 'login'
        ? { correo: form.correo, password: form.password }
        : form;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'No se pudo completar la acción');
      }
      onLogin(data);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="login-page">
      <div className="hero-card">
        <span className="badge">Proyecto Seguridad Arequipa</span>
        <h1>Sistema de Seguridad Ciudadana</h1>
        <p>
          Plataforma para registrar incidencias, consultar reportes, visualizar zonas de riesgo,
          usar geolocalización externa y simular pago de mantenimiento del sistema.
        </p>
        <div className="criteria-grid small">
          <span>Backend Django REST</span>
          <span>Frontend React</span>
          <span>API externa mapas</span>
          <span>Pago simulado</span>
        </div>
      </div>

      <form className="login-card" onSubmit={submit}>
        <h2>{mode === 'login' ? 'Iniciar sesión' : 'Registrar usuario'}</h2>
        <p className="hint">Usuario demo: admin@seguridad.pe / 123456</p>

        {mode === 'register' && (
          <>
            <label>Nombre</label>
            <input name="nombre" value={form.nombre} onChange={update} placeholder="Nombre completo" />
            <label>Rol</label>
            <select name="rol" value={form.rol} onChange={update}>
              <option value="ADMINISTRADOR">Administrador</option>
              <option value="POLICIA">Policía</option>
              <option value="CIUDADANO">Ciudadano</option>
            </select>
          </>
        )}

        <label>Correo</label>
        <input name="correo" type="email" value={form.correo} onChange={update} />
        <label>Contraseña</label>
        <input name="password" type="password" value={form.password} onChange={update} />

        {message && <div className="error-box">{message}</div>}
        <button className="primary-button" disabled={loading}>{loading ? 'Procesando...' : 'Entrar al sistema'}</button>
        <button type="button" className="ghost-button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Crear una cuenta' : 'Ya tengo cuenta'}
        </button>
      </form>
    </section>
  );
}

export default Login;
