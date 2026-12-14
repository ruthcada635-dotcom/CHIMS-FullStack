const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
export function getToken() {
  return localStorage.getItem('chims_token') || '';
}
async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && getToken()) {
      localStorage.removeItem('chims_token');
      localStorage.removeItem('chims_user');
      window.dispatchEvent(new Event('chims-session-expired'));
    }
    throw new Error(data.error || 'Request failed.');
  }
  return data;
}
export const api = {
  health: () => request('/api/health'),
  publicOverview: () => request('/api/public/overview'),
  summary: () => request('/api/dashboard/summary'),
  login: v => request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(v)
  }),
  me: () => request('/api/auth/me'),
  list: (name, q = '', status) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (name === 'residents' && status) params.set('status', status);
    const query = params.toString();
    return request(`/api/${name}${query ? `?${query}` : ''}`);
  },
  create: (name, v) => request(`/api/${name}`, {
    method: 'POST',
    body: JSON.stringify(v)
  }),
  update: (name, id, v) => request(`/api/${name}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(v)
  }),
  archive: (name, id) => request(`/api/${name}/${id}`, {
    method: 'DELETE'
  }),
  restore: (name, id) => request(`/api/${name}/${id}/restore`, {
    method: 'POST'
  }),
    // Permanently delete an archived resident.
  deleteResident: id => request(`/api/residents/${id}/permanent`, {
    method: 'DELETE'
  }),
  createUser: v => request('/api/users/create', {
    method: 'POST',
    body: JSON.stringify(v)
  }),
  stockIn: v => request('/api/inventory/stock-in', {
    method: 'POST',
    body: JSON.stringify(v)
  }),
  distribute: v => request('/api/inventory/distribute', {
    method: 'POST',
    body: JSON.stringify(v)
  })
};
