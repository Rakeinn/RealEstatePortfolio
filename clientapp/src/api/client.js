const BASE = '';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    ...options,
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getHome: () => request('/api/home'),
  getLiving: () => request('/api/living'),
  getProjects: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const query = qs.toString();
    return request(`/api/projects${query ? `?${query}` : ''}`);
  },
  getProjectBySlug: (slug) => request(`/api/projects/${encodeURIComponent(slug)}`),
  submitContact: (payload) =>
    request('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  // Auth
  me: () => request('/api/auth/me'),
  login: (payload) =>
    request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  // Admin
  getDashboard: () => request('/api/admin/dashboard'),
  getAdminProjects: () => request('/api/admin/projects'),
  getAdminProject: (id) => request(`/api/admin/projects/${id}`),
  createProject: (formData) =>
    request('/api/admin/projects', {
      method: 'POST',
      body: formData,
    }),
  updateProject: (id, formData) =>
    request(`/api/admin/projects/${id}`, {
      method: 'PUT',
      body: formData,
    }),
  deleteProject: (id) => request(`/api/admin/projects/${id}`, { method: 'DELETE' }),
  setPrimaryImage: (buildingId, imageId) =>
    request(`/api/admin/projects/${buildingId}/images/${imageId}/primary`, { method: 'POST' }),
  deleteImage: (imageId) => request(`/api/admin/images/${imageId}`, { method: 'DELETE' }),
  getLeads: () => request('/api/admin/leads'),
  markLeadRead: (id) => request(`/api/admin/leads/${id}/read`, { method: 'POST' }),
  deleteLead: (id) => request(`/api/admin/leads/${id}`, { method: 'DELETE' }),
  getContent: () => request('/api/admin/content'),
  updateContent: (id, contentValue) =>
    request(`/api/admin/content/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentValue }),
    }),
};
