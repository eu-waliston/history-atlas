import { useEffect, useState } from 'react';
import { api } from '../../api/client';

type AuthState = {
  user: { id: string; email: string; role: string } | null;
  ready: boolean;
};

export function useAuth() {
  const [state, setState] = useState<AuthState>({ user: null, ready: false });

  useEffect(() => {
    const token = localStorage.getItem('atlas_token');
    if (!token) { setState({ user: null, ready: true }); return; }
    api('/api/auth/me')
      .then(user => setState({ user, ready: true }))
      .catch(() => { localStorage.removeItem('atlas_token'); setState({ user: null, ready: true }); });
  }, []);

  async function login(email: string, password: string) {
    const res = await api<{ token: string; user: any }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('atlas_token', res.token);
    setState({ user: res.user, ready: true });
    return res.user;
  }

  function logout() {
    localStorage.removeItem('atlas_token');
    setState({ user: null, ready: true });
  }

  return { ...state, login, logout };
}