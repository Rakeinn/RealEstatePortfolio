import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

const EMPTY_FORM = {
  name: '',
  slug: '',
  address: '',
  latitude: 23.8103,
  longitude: 90.4125,
  status: 2,
  completionYear: 2026,
  sisterConcern: 'Recent Living Ltd',
  propertyType: 'Residential',
  totalUnits: '',
  handoverDate: '',
  facing: '',
  storied: '',
  apartmentSize: '',
  landSize: '',
  apartmentContains: '',
  structuralFeatures: '',
  longDescription: '',
  neighborhoodSchools: '',
  neighborhoodHospitals: '',
  neighborhoodTransit: '',
};

export default function AdminPage() {
  const { user } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [projects, setProjects] = useState([]);
  const [leads, setLeads] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [files, setFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!user.loading && !user.isAuthenticated) {
      navigate('/login');
    }
  }, [user, navigate]);

  const loadAll = async () => {
    try {
      const [d, p, l] = await Promise.all([api.getDashboard(), api.getAdminProjects(), api.getLeads()]);
      setDashboard(d);
      setProjects(p.projects || []);
      setLeads(l.leads || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (user.isAuthenticated) loadAll();
  }, [user.isAuthenticated]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setExistingImages([]);
    setFiles([]);
    setTab('editor');
  };

  const openEdit = async (id) => {
    const p = await api.getAdminProject(id);
    setEditingId(id);
    setForm({
      name: p.name || '',
      slug: p.slug || '',
      address: p.address || '',
      latitude: p.latitude || 23.8103,
      longitude: p.longitude || 90.4125,
      status: p.status ?? 2,
      completionYear: p.completionYear || '',
      sisterConcern: p.sisterConcern || 'Recent Living Ltd',
      propertyType: p.propertyType || 'Residential',
      totalUnits: p.totalUnits || '',
      handoverDate: p.handoverDate || '',
      facing: p.facing || '',
      storied: p.storied || '',
      apartmentSize: p.apartmentSize || '',
      landSize: p.landSize || '',
      apartmentContains: p.apartmentContains || '',
      structuralFeatures: p.structuralFeatures || '',
      longDescription: p.longDescription || '',
      neighborhoodSchools: p.neighborhoodSchools || '',
      neighborhoodHospitals: p.neighborhoodHospitals || '',
      neighborhoodTransit: p.neighborhoodTransit || '',
    });
    setExistingImages(p.images || []);
    setFiles([]);
    setTab('editor');
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') fd.append(k, v);
    });
    for (const f of files) fd.append('NewImages', f);

    try {
      if (editingId) {
        await api.updateProject(editingId, fd);
        setStatusMsg('Project updated successfully in Neon DB!');
      } else {
        await api.createProject(fd);
        setStatusMsg('New project published to Neon DB!');
      }
      await loadAll();
      setTab('projects');
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleDeleteProject = async (id, name) => {
    if (!window.confirm(`Delete "${name}" permanently from Neon DB?`)) return;
    await api.deleteProject(id);
    await loadAll();
  };

  if (user.loading || !user.isAuthenticated) {
    return <div className="container py-5 text-center">Loading Admin Portal...</div>;
  }

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <span className="badge-editorial d-inline-block mb-1">Neon PostgreSQL Admin</span>
          <h2 className="fw-bold font-serif mb-0">Portfolio &amp; Lead Management</h2>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button
            className={`btn btn-sm rounded-pill px-3 ${tab === 'dashboard' ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setTab('dashboard')}
          >
            Dashboard
          </button>
          <button
            className={`btn btn-sm rounded-pill px-3 ${tab === 'projects' ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setTab('projects')}
          >
            Projects ({projects.length})
          </button>
          <button
            className={`btn btn-sm rounded-pill px-3 ${tab === 'leads' ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setTab('leads')}
          >
            Leads ({leads.length})
          </button>
          <button className="btn btn-sm btn-success rounded-pill px-3" onClick={openCreate}>
            <i className="bi bi-plus-lg me-1" />New Project
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="alert alert-info alert-dismissible fade show">
          {statusMsg}
          <button type="button" className="btn-close" onClick={() => setStatusMsg('')} />
        </div>
      )}

      {tab === 'dashboard' && dashboard && (
        <div className="row g-4">
          {[
            ['Total Projects', dashboard.totalProjects, 'primary'],
            ['Completed', dashboard.completedProjects, 'success'],
            ['Ongoing', dashboard.ongoingProjects, 'info'],
            ['Unread Leads', dashboard.unreadLeads, 'warning'],
          ].map(([label, val, color]) => (
            <div key={label} className="col-6 col-md-3">
              <div className="glass-card p-4 text-center">
                <div className={`display-5 fw-bold font-serif text-${color}`}>{val}</div>
                <small className="text-muted text-uppercase fw-semibold">{label}</small>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'projects' && (
        <div className="glass-card p-4">
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Concern</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="d-flex align-items-center gap-3">
                        <img
                          src={p.primaryImage}
                          alt={p.name}
                          style={{ width: '52px', height: '40px', objectFit: 'cover' }}
                          className="rounded-2"
                        />
                        <div>
                          <Link to={`/projects/${p.slug}`} className="fw-bold text-decoration-none">
                            {p.name}
                          </Link>
                          <div className="small text-muted">{p.address}</div>
                        </div>
                      </div>
                    </td>
                    <td>{p.propertyType}</td>
                    <td>
                      <span className={`badge badge-status-${p.statusText.toLowerCase()}`}>{p.statusText}</span>
                    </td>
                    <td className="small">{p.sisterConcern}</td>
                    <td className="text-end">
                      <button className="btn btn-sm btn-outline-primary me-2 rounded-pill" onClick={() => openEdit(p.id)}>
                        Edit
                      </button>
                      <button className="btn btn-sm btn-outline-danger rounded-pill" onClick={() => handleDeleteProject(p.id, p.name)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'leads' && (
        <div className="glass-card p-4">
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Subject &amp; Concern</th>
                  <th>Message</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id} className={!l.isRead ? 'fw-semibold' : ''}>
                    <td>
                      <div>{l.clientName}</div>
                      <small className="text-muted">{l.emailAddress} &bull; {l.phoneNumber}</small>
                    </td>
                    <td>
                      <div>{l.subject}</div>
                      <span className="badge bg-primary bg-opacity-10 text-primary">{l.targetedConcern}</span>
                    </td>
                    <td className="small text-muted" style={{ maxWidth: '300px' }}>
                      {l.message}
                    </td>
                    <td className="text-end">
                      {!l.isRead && (
                        <button
                          className="btn btn-sm btn-outline-success me-2 rounded-pill"
                          onClick={async () => {
                            await api.markLeadRead(l.id);
                            loadAll();
                          }}
                        >
                          Mark Read
                        </button>
                      )}
                      <button
                        className="btn btn-sm btn-outline-danger rounded-pill"
                        onClick={async () => {
                          await api.deleteLead(l.id);
                          loadAll();
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'editor' && (
        <form onSubmit={handleSaveProject} className="glass-card p-4">
          <h4 className="fw-bold font-serif mb-4">{editingId ? `Edit Project` : 'Publish New Project'}</h4>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Project Name *</label>
              <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">URL Slug</label>
              <input className="form-control" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Category</label>
              <select className="form-select" value={form.propertyType} onChange={(e) => setForm({ ...form, propertyType: e.target.value })}>
                <option value="Residential">Residential</option>
                <option value="Commercial">Commercial</option>
                <option value="Mix">Mix (Commercial + Residential)</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Status</label>
              <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: Number(e.target.value) })}>
                <option value={1}>Upcoming</option>
                <option value={2}>Ongoing</option>
                <option value={3}>Completed</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Sister Concern</label>
              <select className="form-select" value={form.sisterConcern} onChange={(e) => setForm({ ...form, sisterConcern: e.target.value })}>
                <option value="Recent Living Ltd">Recent Living Ltd</option>
                <option value="Recent Properties Ltd">Recent Properties Ltd</option>
                <option value="Recent Living Interior">Recent Living Interior</option>
              </select>
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">Address</label>
              <input className="form-control" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Handover Timeline</label>
              <input className="form-control" placeholder="Handover on December 2025" value={form.handoverDate} onChange={(e) => setForm({ ...form, handoverDate: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Facing</label>
              <input className="form-control" placeholder="East Facing" value={form.facing} onChange={(e) => setForm({ ...form, facing: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Storied / Floors</label>
              <input className="form-control" placeholder="B+G+ 08 Floors" value={form.storied} onChange={(e) => setForm({ ...form, storied: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Land Size</label>
              <input className="form-control" placeholder="8 Katha" value={form.landSize} onChange={(e) => setForm({ ...form, landSize: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Apartment Size (Sq. Ft.)</label>
              <input className="form-control" placeholder="1466 Sq. Ft. | 1133 Sq. Ft." value={form.apartmentSize} onChange={(e) => setForm({ ...form, apartmentSize: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Apartment Contains (comma-separated)</label>
              <input className="form-control" value={form.apartmentContains} onChange={(e) => setForm({ ...form, apartmentContains: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">Common Features &amp; Amenities (comma-separated)</label>
              <input className="form-control" value={form.structuralFeatures} onChange={(e) => setForm({ ...form, structuralFeatures: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">Overview / Description (HTML)</label>
              <textarea rows="3" className="form-control" value={form.longDescription} onChange={(e) => setForm({ ...form, longDescription: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Neighborhood: Schools (one per line)</label>
              <textarea rows="3" className="form-control" value={form.neighborhoodSchools} onChange={(e) => setForm({ ...form, neighborhoodSchools: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Neighborhood: Hospitals (one per line)</label>
              <textarea rows="3" className="form-control" value={form.neighborhoodHospitals} onChange={(e) => setForm({ ...form, neighborhoodHospitals: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Neighborhood: Bus/Train/Airport (one per line)</label>
              <textarea rows="3" className="form-control" value={form.neighborhoodTransit} onChange={(e) => setForm({ ...form, neighborhoodTransit: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">Upload Project Images</label>
              <input type="file" multiple accept="image/*" className="form-control" onChange={(e) => setFiles(Array.from(e.target.files || []))} />
            </div>

            {existingImages.length > 0 && (
              <div className="col-12">
                <label className="form-label small fw-semibold">Existing Photos</label>
                <div className="d-flex flex-wrap gap-3">
                  {existingImages.map((img) => (
                    <div key={img.id} className="border rounded-3 p-2 text-center" style={{ width: '130px' }}>
                      <img src={img.imagePath} alt="" style={{ width: '100%', height: '80px', objectFit: 'cover' }} className="rounded-2 mb-2" />
                      <div className="d-flex justify-content-between gap-1">
                        <button
                          type="button"
                          className={`btn btn-xs ${img.isPrimary ? 'btn-success' : 'btn-outline-secondary'}`}
                          style={{ fontSize: '11px', padding: '2px 6px' }}
                          onClick={async () => {
                            await api.setPrimaryImage(editingId, img.id);
                            openEdit(editingId);
                          }}
                        >
                          {img.isPrimary ? 'Primary' : 'Set Main'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-xs btn-outline-danger"
                          style={{ fontSize: '11px', padding: '2px 6px' }}
                          onClick={async () => {
                            await api.deleteImage(img.id);
                            openEdit(editingId);
                          }}
                        >
                          X
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="col-12 d-flex gap-2 mt-3">
              <button type="submit" className="btn btn-primary rounded-pill px-4 fw-bold">
                Save Project
              </button>
              <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setTab('projects')}>
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
