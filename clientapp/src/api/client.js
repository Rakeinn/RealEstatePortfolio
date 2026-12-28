const BASE = '';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    ...options,
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    const firstModelError =
      data?.errors && typeof data.errors === 'object'
        ? Object.values(data.errors).flat().find(Boolean)
        : null;
    throw new Error(data?.error || data?.message || firstModelError || data?.title || `Request failed (${res.status})`);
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
  upsertContent: (payload) =>
    request('/api/admin/content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteContent: (id) => request(`/api/admin/content/${id}`, { method: 'DELETE' }),

  // Inventory Management (Buildings, Flats, Materials)
  getInventorySummary: () => request('/api/admin/inventory/summary'),
  getFlats: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const query = qs.toString();
    return request(`/api/admin/inventory/flats${query ? `?${query}` : ''}`);
  },
  createFlat: (payload) =>
    request('/api/admin/inventory/flats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  bulkCreateFlats: (payload) =>
    request('/api/admin/inventory/flats/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateFlat: (id, payload) =>
    request(`/api/admin/inventory/flats/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateFlatStatus: (id, payload) =>
    request(`/api/admin/inventory/flats/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteFlat: (id) => request(`/api/admin/inventory/flats/${id}`, { method: 'DELETE' }),
  getMaterials: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== false) qs.set(k, v);
    });
    const query = qs.toString();
    return request(`/api/admin/inventory/materials${query ? `?${query}` : ''}`);
  },
  createMaterial: (payload) =>
    request('/api/admin/inventory/materials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateMaterial: (id, payload) =>
    request(`/api/admin/inventory/materials/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  adjustMaterialStock: (id, payload) =>
    request(`/api/admin/inventory/materials/${id}/adjust`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteMaterial: (id) => request(`/api/admin/inventory/materials/${id}`, { method: 'DELETE' }),

  // Finance & Accounting (Admin/Editor)
  getFinanceSummary: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.company) qs.set('company', params.company);
    if (params.buildingId) qs.set('buildingId', params.buildingId);
    const q = qs.toString();
    return request(`/api/admin/finance/summary${q ? `?${q}` : ''}`);
  },
  getFinanceAccounts: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.category) qs.set('category', params.category);
    if (params.company) qs.set('company', params.company);
    if (params.buildingId) qs.set('buildingId', params.buildingId);
    if (params.search) qs.set('search', params.search);
    if (params.onlyNonZero) qs.set('onlyNonZero', 'true');
    const q = qs.toString();
    return request(`/api/admin/finance/accounts${q ? `?${q}` : ''}`);
  },
  getFinanceAccountLedger: (id) => request(`/api/admin/finance/accounts/${id}`),
  getFinanceMonthlyDue: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.company) qs.set('company', params.company);
    if (params.buildingId) qs.set('buildingId', params.buildingId);
    const q = qs.toString();
    return request(`/api/admin/finance/monthly-due${q ? `?${q}` : ''}`);
  },
  createFinanceAccount: (payload) =>
    request('/api/admin/finance/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateFinanceAccount: (id, payload) =>
    request(`/api/admin/finance/accounts/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteFinanceAccount: (id) => request(`/api/admin/finance/accounts/${id}`, { method: 'DELETE' }),
  getFinanceTransactions: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.accountId) qs.set('accountId', params.accountId);
    if (params.category) qs.set('category', params.category);
    if (params.company) qs.set('company', params.company);
    if (params.buildingId) qs.set('buildingId', params.buildingId);
    if (params.entryKind) qs.set('entryKind', params.entryKind);
    if (params.periodMonth) qs.set('periodMonth', params.periodMonth);
    if (params.limit) qs.set('limit', params.limit);
    if (params.search) qs.set('search', params.search);
    const q = qs.toString();
    return request(`/api/admin/finance/transactions${q ? `?${q}` : ''}`);
  },
  createFinanceTransaction: (payload) =>
    request('/api/admin/finance/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateFinanceTransaction: (id, payload) =>
    request(`/api/admin/finance/transactions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteFinanceTransaction: (id) => request(`/api/admin/finance/transactions/${id}`, { method: 'DELETE' }),

  getFinanceReportPdfUrl: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.period) qs.set('period', params.period);
    if (params.year) qs.set('year', params.year);
    if (params.month) qs.set('month', params.month);
    if (params.company) qs.set('company', params.company);
    if (params.category) qs.set('category', params.category);
    if (params.buildingId) qs.set('buildingId', params.buildingId);
    const q = qs.toString();
    return `/api/admin/finance/report/pdf${q ? `?${q}` : ''}`;
  },
  getFinanceReportCsvUrl: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.period) qs.set('period', params.period);
    if (params.year) qs.set('year', params.year);
    if (params.month) qs.set('month', params.month);
    if (params.company) qs.set('company', params.company);
    if (params.category) qs.set('category', params.category);
    if (params.buildingId) qs.set('buildingId', params.buildingId);
    if (params.accountId) qs.set('accountId', params.accountId);
    const q = qs.toString();
    return `/api/admin/finance/report/csv${q ? `?${q}` : ''}`;
  },
  getInventoryReportPdfUrl: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.period) qs.set('period', params.period);
    if (params.year) qs.set('year', params.year);
    if (params.month) qs.set('month', params.month);
    if (params.buildingId) qs.set('buildingId', params.buildingId);
    const q = qs.toString();
    return `/api/admin/inventory/report/pdf${q ? `?${q}` : ''}`;
  },
  getInventoryReportCsvUrl: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.buildingId) qs.set('buildingId', params.buildingId);
    const q = qs.toString();
    return `/api/admin/inventory/report/csv${q ? `?${q}` : ''}`;
  },
};
