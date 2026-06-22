import { useEffect, useState } from 'react';
import './App.css';
import Login from './Login';
import Dashboard from './Dashboard';

const API_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';

function App() {
  const [session, setSession] = useState(() => {
    const saved = localStorage.getItem('seguridad_session');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    if (session) {
      localStorage.setItem('seguridad_session', JSON.stringify(session));
    } else {
      localStorage.removeItem('seguridad_session');
    }
  }, [session]);

  const logout = () => setSession(null);

  return (
    <main className="app-shell">
      {!session ? (
        <Login apiUrl={API_URL} onLogin={setSession} />
      ) : (
        <Dashboard apiUrl={API_URL} session={session} onLogout={logout} />
      )}
    </main>
  );
}

export default App;
