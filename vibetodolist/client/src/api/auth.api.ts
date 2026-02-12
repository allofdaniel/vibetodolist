import api from './client';

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; name: string };
}

interface RegisterResponse {
  user: { id: string; email: string; name: string };
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const res = await api.post('/auth/login', { email, password });
  return res.data as AuthResponse;
}

export async function register(email: string, password: string, name: string): Promise<RegisterResponse> {
  const res = await api.post('/auth/register', { email, password, name: name.trim() });
  return res.data as RegisterResponse;
}
