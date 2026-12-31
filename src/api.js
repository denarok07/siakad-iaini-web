export const API_BASE = (import.meta.env.VITE_API_URL || 'https://siakad-iaini-api3.vercel.app').replace(/\/+$/, '');

export async function apiFetch(path, { token, method = 'GET', body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });

  const data = await res.json().catch(() => ({ ok: false, error: 'Respons server bukan JSON valid.' }));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Permintaan gagal (HTTP ${res.status})`);
  }
  return data;
}

