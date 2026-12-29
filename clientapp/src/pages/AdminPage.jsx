import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import FinancePanel from '../components/FinancePanel';
import CmsPanel from '../components/CmsPanel';
import PdfExportBar from '../components/PdfExportBar';

const EMPTY_PROJECT_FORM = {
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

const EMPTY_FLAT_FORM = {
  buildingId: '',
  unitNumber: '',
  floorLabel: '',
  unitType: 'Residential',
  areaSqFt: '',
  bedrooms: 3,
  bathrooms: 3,
  balconies: 2,
  facing: '',
  availabilityStatus: 'Available',
  allotteeName: '',
  allotteePhone: '',
  notes: '',
};

const EMPTY_MATERIAL_FORM = {
  buildingId: '',
  materialName: '',
  category: 'Cement',
  unit: 'Bags',
  quantityInStock: '',
  reorderLevel: '',
  supplierName: '',
  storageLocation: '',
  notes: '',
};

const FLAT_BADGE = {
  Available: 'bg-success',
  Reserved: 'bg-warning text-dark',
  Sold: 'bg-primary',
  Landowner: 'bg-info text-dark',
};

const MATERIAL_CATEGORIES = [
  'Cement',
  'Steel & Rebar',
  'Aggregates & Sand',
  'Bricks & Blocks',
  'Finishing & Tiles',
  'Electrical & Plumbing',
  'Paint & Hardware',
  'General',
];

export default function AdminPage() {
  const { user, notify } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const resolveSectionFromPath = useCallback((pathname) => {
    const p = (pathname || '').toLowerCase();
    if (p.includes('/admin/inventory')) return 'inventory';
    if (p.includes('/admin/finance')) return 'finance';
    if (p.includes('/admin/content')) return 'content';
    if (p.includes('/admin/projects')) return 'projects';
    if (p.includes('/admin/leads')) return 'leads';
    return 'dashboard';
  }, []);

  const [tab, setTabState] = useState(() => resolveSectionFromPath(location.pathname));
  const [invSubTab, setInvSubTab] = useState('flats'); // 'rollup' | 'flats' | 'materials'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const setTab = useCallback(
    (next) => {
      setMobileMenuOpen(false);
      if (next === 'flats') {
        setInvSubTab('flats');
        setTabState('flats');
        if (!location.pathname.toLowerCase().includes('/admin/inventory')) navigate('/admin/inventory');
        return;
      }
      if (next === 'materials') {
        setInvSubTab('materials');
        setTabState('materials');
        if (!location.pathname.toLowerCase().includes('/admin/inventory')) navigate('/admin/inventory');
        return;
      }
      if (next === 'inventory') {
        setTabState(invSubTab === 'rollup' ? 'inventory-rollup' : invSubTab);
        navigate('/admin/inventory');
        return;
      }
      if (next === 'finance') {
        setTabState('finance');
        navigate('/admin/finance');
        return;
      }
      if (next === 'content') {
        setTabState('content');
        navigate('/admin/content');
        return;
      }
      if (next === 'projects' || next === 'editor') {
        setTabState(next);
        if (!location.pathname.toLowerCase().includes('/admin/projects')) navigate('/admin/projects');
        return;
      }
      if (next === 'leads') {
        setTabState('leads');
        navigate('/admin/leads');
        return;
      }
      setTabState('dashboard');
      navigate('/admin');
    },
    [invSubTab, location.pathname, navigate]
  );

  useEffect(() => {
    const section = resolveSectionFromPath(location.pathname);
    if (section === 'inventory') {
      setTabState((prev) => (prev === 'flats' || prev === 'materials' || prev === 'inventory-rollup' ? prev : invSubTab));
    } else if (section === 'projects') {
      setTabState((prev) => (prev === 'editor' ? 'editor' : 'projects'));
    } else {
      setTabState(section);
    }
  }, [location.pathname, invSubTab, resolveSectionFromPath]);

  const handleFinanceToast = useCallback(
    (msg, type = 'success') => {
      setStatusMsg(msg);
      notify(msg, type === 'error' ? 'danger' : type);
    },
    [notify]
  );
  const [dashboard, setDashboard] = useState(null);
  const [inventorySummary, setInventorySummary] = useState(null);
  const [projects, setProjects] = useState([]);
  const [flats, setFlats] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [materialCategories, setMaterialCategories] = useState([]);
  const [leads, setLeads] = useState([]);

  // Project Editor State
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PROJECT_FORM);
  const [files, setFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);

  // Flats Filter & Form State
  const [flatFilter, setFlatFilter] = useState({ buildingId: '', status: '', search: '' });
  const [flatViewMode, setFlatViewMode] = useState('grid'); // 'grid' | 'table'
  const [showFlatForm, setShowFlatForm] = useState(false);
  const [showBulkFlatForm, setShowBulkFlatForm] = useState(false);
  const [bulkFlatForm, setBulkFlatForm] = useState({
    buildingId: '',
    floorStart: 1,
    floorEnd: 8,
    unitPrefixes: 'A, B',
    landownerPrefixes: '',
    unitType: 'Residential',
    areaSqFt: 1350,
    bedrooms: 3,
    bathrooms: 3,
    balconies: 2,
    facing: 'South Facing',
    defaultStatus: 'Available',
  });
  const [editingFlatId, setEditingFlatId] = useState(null);
  const [flatForm, setFlatForm] = useState(EMPTY_FLAT_FORM);

  // Materials Filter, Form & Quick Adjust State
  const [matFilter, setMatFilter] = useState({ buildingId: '', category: '', lowStockOnly: false, search: '' });
  const [showMatForm, setShowMatForm] = useState(false);
  const [editingMatId, setEditingMatId] = useState(null);
  const [matForm, setMatForm] = useState(EMPTY_MATERIAL_FORM);
  const [stockDeltaMap, setStockDeltaMap] = useState({});

  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!user.loading && !user.isAuthenticated) {
      navigate('/login');
    }
  }, [user, navigate]);

  const loadAll = async () => {
    try {
      const [d, p, l, inv, f, m] = await Promise.all([
        api.getDashboard(),
        api.getAdminProjects(),
        api.getLeads(),
        api.getInventorySummary(),
        api.getFlats(),
        api.getMaterials(),
      ]);
      setDashboard(d);
      setProjects(p.projects || []);
      setLeads(l.leads || []);
      setInventorySummary(inv);
      setFlats(f.flats || []);
      setMaterials(m.materials || []);
      setMaterialCategories(m.categories || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (user.isAuthenticated) loadAll();
  }, [user.isAuthenticated]);

  // Filtered Flats & Materials (client-side responsive filtering + server data)
  const filteredFlats = useMemo(() => {
    const q = flatFilter.search.trim().toLowerCase();
    return flats.filter((f) => {
      if (flatFilter.buildingId && String(f.buildingId) !== String(flatFilter.buildingId)) return false;
      if (flatFilter.status && f.availabilityStatus !== flatFilter.status) return false;
      if (
        q &&
        !f.unitNumber.toLowerCase().includes(q) &&
        !f.floorLabel.toLowerCase().includes(q) &&
        !(f.allotteeName || '').toLowerCase().includes(q) &&
        !(f.buildingName || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [flats, flatFilter]);

  const filteredMaterials = useMemo(() => {
    const q = matFilter.search.trim().toLowerCase();
    return materials.filter((m) => {
      if (matFilter.buildingId === '0' && m.buildingId !== null) return false;
      if (matFilter.buildingId && matFilter.buildingId !== '0' && String(m.buildingId) !== String(matFilter.buildingId))
        return false;
      if (matFilter.category && m.category !== matFilter.category) return false;
      if (matFilter.lowStockOnly && !m.isLowStock) return false;
      if (
        q &&
        !m.materialName.toLowerCase().includes(q) &&
        !m.category.toLowerCase().includes(q) &&
        !(m.supplierName || '').toLowerCase().includes(q) &&
        !(m.storageLocation || '').toLowerCase().includes(q) &&
        !(m.buildingName || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [materials, matFilter]);

  // ==================== BUILDINGS HANDLERS ====================
  const openCreateProject = () => {
    setEditingId(null);
    setForm(EMPTY_PROJECT_FORM);
    setExistingImages([]);
    setFiles([]);
    setTab('editor');
  };

  const openEditProject = async (id) => {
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
        notify('Building updated in Neon DB!');
        setStatusMsg('Building updated successfully in Neon DB!');
      } else {
        await api.createProject(fd);
        notify('New building published to Neon DB!');
        setStatusMsg('New building published to Neon DB!');
      }
      await loadAll();
      setTab('projects');
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleDeleteProject = async (id, name) => {
    if (!window.confirm(`Delete "${name}" and its flats permanently?`)) return;
    await api.deleteProject(id);
    notify(`Deleted building "${name}"`, 'info');
    await loadAll();
  };

  // ==================== FLATS HANDLERS ====================
  const openCreateFlat = (preselectBuildingId = '') => {
    setEditingFlatId(null);
    setFlatForm({
      ...EMPTY_FLAT_FORM,
      buildingId: preselectBuildingId || (projects[0]?.id ? String(projects[0].id) : ''),
    });
    setShowFlatForm(true);
    setTab('flats');
  };

  const openEditFlat = (f) => {
    setEditingFlatId(f.id);
    setFlatForm({
      buildingId: String(f.buildingId),
      unitNumber: f.unitNumber || '',
      floorLabel: f.floorLabel || '',
      unitType: f.unitType || 'Residential',
      areaSqFt: f.areaSqFt ?? '',
      bedrooms: f.bedrooms ?? '',
      bathrooms: f.bathrooms ?? '',
      balconies: f.balconies ?? '',
      facing: f.facing || '',
      availabilityStatus: f.availabilityStatus || 'Available',
      allotteeName: f.allotteeName || '',
      allotteePhone: f.allotteePhone || '',
      notes: f.notes || '',
    });
    setShowFlatForm(true);
  };

  const handleSaveFlat = async (e) => {
    e.preventDefault();
    const payload = {
      buildingId: Number(flatForm.buildingId),
      unitNumber: flatForm.unitNumber,
      floorLabel: flatForm.floorLabel,
      unitType: flatForm.unitType,
      areaSqFt: flatForm.areaSqFt !== '' ? Number(flatForm.areaSqFt) : null,
      bedrooms: flatForm.bedrooms !== '' ? Number(flatForm.bedrooms) : null,
      bathrooms: flatForm.bathrooms !== '' ? Number(flatForm.bathrooms) : null,
      balconies: flatForm.balconies !== '' ? Number(flatForm.balconies) : null,
      facing: flatForm.facing || null,
      availabilityStatus: flatForm.availabilityStatus,
      allotteeName: flatForm.allotteeName || null,
      allotteePhone: flatForm.allotteePhone || null,
      notes: flatForm.notes || null,
    };

    try {
      if (editingFlatId) {
        await api.updateFlat(editingFlatId, payload);
        notify(`Updated flat ${payload.unitNumber}`);
      } else {
        await api.createFlat(payload);
        notify(`Added flat ${payload.unitNumber} to inventory`);
      }
      setShowFlatForm(false);
      setEditingFlatId(null);
      await loadAll();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleQuickFlatStatus = async (flat, newStatus) => {
    try {
      await api.updateFlatStatus(flat.id, { availabilityStatus: newStatus });
      notify(`Unit ${flat.unitNumber} marked ${newStatus}`);
      await loadAll();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleDeleteFlat = async (f) => {
    if (!window.confirm(`Remove flat unit "${f.unitNumber}" (${f.buildingName})?`)) return;
    await api.deleteFlat(f.id);
    notify(`Removed flat ${f.unitNumber}`, 'info');
    await loadAll();
  };

  const handleBulkCreateFlats = async (e) => {
    e.preventDefault();
    try {
      const prefixes = bulkFlatForm.unitPrefixes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const landowner = bulkFlatForm.landownerPrefixes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.bulkCreateFlats({
        buildingId: Number(bulkFlatForm.buildingId),
        floorStart: Number(bulkFlatForm.floorStart),
        floorEnd: Number(bulkFlatForm.floorEnd),
        unitPrefixes: prefixes,
        landownerPrefixes: landowner,
        unitType: bulkFlatForm.unitType,
        areaSqFt: bulkFlatForm.areaSqFt ? Number(bulkFlatForm.areaSqFt) : null,
        bedrooms: bulkFlatForm.bedrooms ? Number(bulkFlatForm.bedrooms) : null,
        bathrooms: bulkFlatForm.bathrooms ? Number(bulkFlatForm.bathrooms) : null,
        balconies: bulkFlatForm.balconies ? Number(bulkFlatForm.balconies) : null,
        facing: bulkFlatForm.facing || null,
        defaultStatus: bulkFlatForm.defaultStatus,
      });
      notify(res.message || `Generated ${res.createdCount} flats`);
      setShowBulkFlatForm(false);
      await loadAll();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const flatsByBuilding = useMemo(() => {
    const map = new Map();
    filteredFlats.forEach((f) => {
      const bKey = f.buildingName || 'Unassigned';
      if (!map.has(bKey)) map.set(bKey, new Map());
      const floorMap = map.get(bKey);
      const flKey = f.floorLabel || 'Unassigned Floor';
      if (!floorMap.has(flKey)) floorMap.set(flKey, []);
      floorMap.get(flKey).push(f);
    });
    return Array.from(map.entries()).map(([bName, floorMap]) => ({
      buildingName: bName,
      floors: Array.from(floorMap.entries()),
    }));
  }, [filteredFlats]);

  // ==================== MATERIALS HANDLERS ====================
  const openCreateMaterial = (preselectBuildingId = '') => {
    setEditingMatId(null);
    setMatForm({ ...EMPTY_MATERIAL_FORM, buildingId: preselectBuildingId });
    setShowMatForm(true);
    setTab('materials');
  };

  const openEditMaterial = (m) => {
    setEditingMatId(m.id);
    setMatForm({
      buildingId: m.buildingId ? String(m.buildingId) : '',
      materialName: m.materialName || '',
      category: m.category || 'Cement',
      unit: m.unit || 'Bags',
      quantityInStock: m.quantityInStock ?? 0,
      reorderLevel: m.reorderLevel ?? 0,
      supplierName: m.supplierName || '',
      storageLocation: m.storageLocation || '',
      notes: m.notes || '',
    });
    setShowMatForm(true);
  };

  const handleSaveMaterial = async (e) => {
    e.preventDefault();
    const payload = {
      buildingId: matForm.buildingId ? Number(matForm.buildingId) : null,
      materialName: matForm.materialName,
      category: matForm.category,
      unit: matForm.unit,
      quantityInStock: Number(matForm.quantityInStock || 0),
      reorderLevel: Number(matForm.reorderLevel || 0),
      supplierName: matForm.supplierName || null,
      storageLocation: matForm.storageLocation || null,
      notes: matForm.notes || null,
    };

    try {
      if (editingMatId) {
        await api.updateMaterial(editingMatId, payload);
        notify(`Updated "${payload.materialName}"`);
      } else {
        await api.createMaterial(payload);
        notify(`Added "${payload.materialName}" to materials inventory`);
      }
      setShowMatForm(false);
      setEditingMatId(null);
      await loadAll();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleAdjustStock = async (mat, operation, fixedAmount = null) => {
    const raw = fixedAmount ?? stockDeltaMap[mat.id] ?? 10;
    const amount = Number(raw);
    if (!amount || amount <= 0) return;

    try {
      await api.adjustMaterialStock(mat.id, { operation, amount });
      notify(
        operation === 'consume'
          ? `Issued ${amount} ${mat.unit} of ${mat.materialName}`
          : `Restocked +${amount} ${mat.unit} of ${mat.materialName}`
      );
      await loadAll();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleDeleteMaterial = async (m) => {
    if (!window.confirm(`Delete material "${m.materialName}" from inventory?`)) return;
    await api.deleteMaterial(m.id);
    notify(`Deleted material "${m.materialName}"`, 'info');
    await loadAll();
  };

  if (user.loading || !user.isAuthenticated) {
    return <div className="container py-5 text-center">Loading Inventory Management Portal...</div>;
  }

  const buildingRows = inventorySummary?.buildingsSummary?.items || [];
  const flatsSum = inventorySummary?.flatsSummary || {};
  const matSum = inventorySummary?.materialsSummary || {};
  const isInventoryActive = tab === 'flats' || tab === 'materials' || tab === 'inventory-rollup';
  const unreadLeadsCount = leads.filter((l) => !l.isRead).length;

  const sidebarItems = [
    { key: 'dashboard', label: 'Dashboard Overview', icon: 'bi-speedometer2', to: '/admin', active: tab === 'dashboard' },
    { key: 'projects', label: `Manage Projects (${projects.length})`, icon: 'bi-buildings', to: '/admin/projects', active: tab === 'projects' || tab === 'editor' },
    {
      key: 'inventory',
      label: 'Inventory System',
      icon: 'bi-boxes',
      to: '/admin/inventory',
      active: isInventoryActive,
      badge: matSum.lowStockCount > 0 ? matSum.lowStockCount : null,
      badgeCls: 'bg-danger',
    },
    { key: 'finance', label: 'Finance & Accounting', icon: 'bi-cash-coin', to: '/admin/finance', active: tab === 'finance' },
    { key: 'content', label: 'Edit Website (CMS)', icon: 'bi-file-earmark-richtext', to: '/admin/content', active: tab === 'content' },
    {
      key: 'leads',
      label: `Lead Inbox (${leads.length})`,
      icon: 'bi-inbox',
      to: '/admin/leads',
      active: tab === 'leads',
      badge: unreadLeadsCount > 0 ? unreadLeadsCount : null,
      badgeCls: 'bg-warning text-dark',
    },
  ];

  return (
    <div className="d-flex flex-column flex-lg-row min-vh-100">
      {/* Classic Left Vertical Admin Sidebar */}
      <aside className="admin-sidebar d-none d-lg-flex flex-column p-3 flex-shrink-0">
        <div className="px-2 py-2 mb-3 border-bottom pb-3">
          <div className="small text-uppercase fw-bold text-muted tracking-wider" style={{ fontSize: '0.7rem' }}>
            Management Portal
          </div>
          <div className="fw-bold fs-5 font-serif mt-1">
            <span className="text-primary">RECENT</span> <span className="text-success">ADMIN</span>
          </div>
        </div>

        <nav className="nav flex-column gap-1 mb-auto">
          {sidebarItems.map((item) => (
            <NavLink
              key={item.key}
              to={item.to}
              end={item.key === 'dashboard'}
              className={`admin-nav-link justify-content-between ${item.active ? 'active fw-semibold' : ''}`}
              onClick={() => {
                if (item.key === 'projects' && tab === 'editor') setTabState('projects');
              }}
            >
              <span className="d-flex align-items-center gap-2">
                <i className={`bi ${item.icon} fs-5`} />
                <span>{item.label}</span>
              </span>
              {item.badge && <span className={`badge rounded-pill ${item.badgeCls}`}>{item.badge}</span>}
            </NavLink>
          ))}
        </nav>

        <hr className="my-3" />
        <div className="d-grid gap-2 px-1">
          <Link to="/" className="btn btn-outline-secondary rounded-pill btn-sm d-flex align-items-center justify-content-center gap-2">
            <i className="bi bi-box-arrow-up-right" /> View Public Site
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-grow-1 p-3 p-md-4 p-xl-5 overflow-hidden">
        {/* Mobile / Tablet Admin Section Bar */}
        <div className="d-lg-none mb-4">
          <div className="glass-card p-3">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <div className="small text-muted fw-semibold">Admin Portal</div>
                <div className="fw-bold">{sidebarItems.find((i) => i.active)?.label || 'Dashboard'}</div>
              </div>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm rounded-pill px-3"
                onClick={() => setMobileMenuOpen((v) => !v)}
              >
                <i className={`bi ${mobileMenuOpen ? 'bi-x-lg' : 'bi-list'} me-1`} /> Menu
              </button>
            </div>
            {mobileMenuOpen && (
              <div className="nav flex-column gap-1 mt-3 pt-3 border-top">
                {sidebarItems.map((item) => (
                  <Link
                    key={item.key}
                    to={item.to}
                    className={`admin-nav-link justify-content-between ${item.active ? 'active fw-semibold' : ''}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <span className="d-flex align-items-center gap-2">
                      <i className={`bi ${item.icon}`} />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && <span className={`badge rounded-pill ${item.badgeCls}`}>{item.badge}</span>}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {statusMsg && (
          <div className="alert alert-info alert-dismissible fade show">
            {statusMsg}
            <button type="button" className="btn-close" onClick={() => setStatusMsg('')} />
          </div>
        )}

        {/* Dedicated Inventory System Header + KPI Summary + Sub-Tabs + Export */}
        {isInventoryActive && (
          <div className="d-flex flex-column gap-3 mb-4">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
              <div>
                <h2 className="fw-bold font-serif mb-1">Inventory Management</h2>
                <p className="text-muted small mb-0">
                  Manage apartments floor-by-floor, allottee status, and construction material stock.
                </p>
              </div>
              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill px-3 ${tab === 'flats' ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => { setInvSubTab('flats'); setTabState('flats'); }}
                >
                  <i className="bi bi-door-open me-1" />Flats &amp; Floors ({flats.length})
                </button>
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill px-3 ${tab === 'materials' ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => { setInvSubTab('materials'); setTabState('materials'); }}
                >
                  <i className="bi bi-boxes me-1" />Materials ({materials.length})
                  {matSum.lowStockCount > 0 && (
                    <span className="badge bg-danger rounded-pill ms-1">{matSum.lowStockCount}</span>
                  )}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill px-3 ${tab === 'inventory-rollup' ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => { setInvSubTab('rollup'); setTabState('inventory-rollup'); }}
                >
                  <i className="bi bi-building-check me-1" />By Building ({buildingRows.length})
                </button>
              </div>
            </div>

            {/* Clean Inventory 4-KPI Strip */}
            <div className="row g-3">
              <div className="col-6 col-xl-3">
                <div className="glass-card p-3 h-100">
                  <div className="small text-muted fw-semibold">Buildings</div>
                  <div className="fs-4 fw-bold font-serif text-primary">{buildingRows.length}</div>
                  <div className="small text-muted">{dashboard?.ongoingProjects ?? 0} Ongoing · {dashboard?.completedProjects ?? 0} Done</div>
                </div>
              </div>
              <div className="col-6 col-xl-3">
                <div className="glass-card p-3 h-100">
                  <div className="small text-muted fw-semibold">Flat Availability</div>
                  <div className="fs-4 fw-bold font-serif text-success">
                    {flatsSum.available ?? 0} <span className="fs-6 fw-normal text-muted">/ {flatsSum.total ?? flats.length} Open</span>
                  </div>
                  <div className="small text-muted">{flatsSum.sold ?? 0} Sold · {flatsSum.reserved ?? 0} Reserved · {flatsSum.landowner ?? 0} Landowner</div>
                </div>
              </div>
              <div className="col-6 col-xl-3">
                <div className="glass-card p-3 h-100">
                  <div className="small text-muted fw-semibold">Tracked Flat Area</div>
                  <div className="fs-4 fw-bold font-serif">{Number(flatsSum.totalSqFt || 0).toLocaleString()} <span className="fs-6 fw-normal text-muted">Sq. Ft.</span></div>
                  <div className="small text-muted">Across all units</div>
                </div>
              </div>
              <div className="col-6 col-xl-3">
                <div className="glass-card p-3 h-100">
                  <div className="small text-muted fw-semibold">Material Stock Health</div>
                  <div className={`fs-4 fw-bold font-serif ${matSum.lowStockCount > 0 ? 'text-danger' : 'text-success'}`}>
                    {matSum.lowStockCount > 0 ? `${matSum.lowStockCount} Low Alerts` : 'All Healthy'}
                  </div>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none small"
                    onClick={() => { setMatFilter({ buildingId: '', category: '', lowStockOnly: true, search: '' }); setTab('materials'); }}
                  >
                    {matSum.total ?? materials.length} items tracked →
                  </button>
                </div>
              </div>
            </div>

            <PdfExportBar
              label="Inventory Report"
              notify={notify}
              buildUrl={({ period, year, month }) =>
                api.getInventoryReportPdfUrl({
                  period,
                  year,
                  month,
                  buildingId: (tab === 'flats' ? flatFilter.buildingId : matFilter.buildingId) || undefined,
                })
              }
              buildCsvUrl={() =>
                api.getInventoryReportCsvUrl({
                  buildingId: (tab === 'flats' ? flatFilter.buildingId : matFilter.buildingId) || undefined,
                })
              }
            />
          </div>
        )}

        {/* Inventory Building Rollup Sub-View */}
        {tab === 'inventory-rollup' && (
          <div className="glass-card p-4">
            <h5 className="fw-bold font-serif mb-3">Building-by-Building Stock Summary</h5>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Building</th>
                    <th>Type &amp; Concern</th>
                    <th>Flats (Avail / Sold / Total)</th>
                    <th>Materials &amp; Low Alerts</th>
                    <th className="text-end">Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {buildingRows.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <div className="fw-bold">{b.name}</div>
                        <small className="text-muted">{b.storied} {b.landSize ? `• ${b.landSize}` : ''}</small>
                      </td>
                      <td>
                        <span className="badge bg-primary bg-opacity-10 text-primary me-1">{b.propertyType}</span>
                        <span className="small text-muted">{b.sisterConcern}</span>
                      </td>
                      <td>
                        <span className="badge bg-success me-1">{b.availableFlats} Avail</span>
                        <span className="badge bg-primary me-1">{b.soldFlats} Sold</span>
                        <span className="small text-muted">/ {b.flatCount}</span>
                      </td>
                      <td>
                        <span className="small">{b.materialCount} items</span>
                        {b.lowStockMaterials > 0 && (
                          <span className="badge bg-danger ms-2">{b.lowStockMaterials} Low</span>
                        )}
                      </td>
                      <td className="text-end text-nowrap">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary rounded-pill px-2 me-1"
                          onClick={() => { setFlatFilter({ buildingId: String(b.id), status: '', search: '' }); setTab('flats'); }}
                        >
                          Flats
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary rounded-pill px-2"
                          onClick={() => { setMatFilter({ buildingId: String(b.id), category: '', lowStockOnly: false, search: '' }); setTab('materials'); }}
                        >
                          Materials
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      {/* ==================== 1. OVERVIEW DASHBOARD ==================== */}
      {tab === 'dashboard' && dashboard && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-6 col-lg-3">
              <div className="glass-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <small className="text-muted text-uppercase fw-semibold">Buildings</small>
                  <i className="bi bi-buildings text-primary fs-5" />
                </div>
                <div className="display-6 fw-bold font-serif text-primary">{dashboard.totalProjects}</div>
                <small className="text-muted">
                  {dashboard.completedProjects} Completed &bull; {dashboard.ongoingProjects} Ongoing
                </small>
              </div>
            </div>

            <div className="col-6 col-lg-3">
              <div className="glass-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <small className="text-muted text-uppercase fw-semibold">Flats Tracked</small>
                  <i className="bi bi-door-open text-success fs-5" />
                </div>
                <div className="display-6 fw-bold font-serif text-success">{flatsSum.total ?? flats.length}</div>
                <small className="text-muted">
                  {flatsSum.available ?? 0} Available &bull; {flatsSum.sold ?? 0} Sold &bull; {flatsSum.reserved ?? 0} Reserved
                </small>
              </div>
            </div>

            <div className="col-6 col-lg-3">
              <div className="glass-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <small className="text-muted text-uppercase fw-semibold">Building Materials</small>
                  <i className="bi bi-boxes text-info fs-5" />
                </div>
                <div className="display-6 fw-bold font-serif text-info">{matSum.total ?? materials.length}</div>
                <small className={matSum.lowStockCount > 0 ? 'text-danger fw-semibold' : 'text-muted'}>
                  {matSum.lowStockCount > 0 ? `${matSum.lowStockCount} Low Stock Alerts` : 'All stock healthy'}
                </small>
              </div>
            </div>

            <div className="col-6 col-lg-3">
              <div className="glass-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <small className="text-muted text-uppercase fw-semibold">Unread Inquiries</small>
                  <i className="bi bi-envelope-exclamation text-warning fs-5" />
                </div>
                <div className="display-6 fw-bold font-serif text-warning">{dashboard.unreadLeads}</div>
                <small className="text-muted">Out of {dashboard.totalLeads} total leads</small>
              </div>
            </div>
          </div>

          <div className="row g-4">
            {/* Building Inventory Rollup */}
            <div className="col-lg-8">
              <div className="glass-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold font-serif mb-0">Building-Wise Stock Summary</h5>
                  <button className="btn btn-sm btn-outline-primary rounded-pill px-3" onClick={() => setTab('flats')}>
                    Manage Flats &rarr;
                  </button>
                </div>
                <div className="table-responsive">
                  <table className="table align-middle mb-0 small">
                    <thead>
                      <tr>
                        <th>Building</th>
                        <th>Status</th>
                        <th>Available</th>
                        <th>Reserved / Sold</th>
                        <th>Materials</th>
                        <th className="text-end">Inspect</th>
                      </tr>
                    </thead>
                    <tbody>
                      {buildingRows.map((b) => (
                        <tr key={b.id}>
                          <td>
                            <div className="fw-bold">{b.name}</div>
                            <span className="text-muted">{b.storied || b.propertyType}</span>
                          </td>
                          <td>
                            <span className={`badge badge-status-${b.statusText.toLowerCase()}`}>{b.statusText}</span>
                          </td>
                          <td>
                            <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25">
                              {b.availableFlats} Open
                            </span>
                          </td>
                          <td>
                            {b.reservedFlats} Reserved &bull; {b.soldFlats} Sold
                          </td>
                          <td>
                            <span>{b.materialCount} items</span>
                            {b.lowStockMaterials > 0 && (
                              <span className="badge bg-danger ms-1">{b.lowStockMaterials} low</span>
                            )}
                          </td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-xs btn-outline-primary rounded-pill me-1"
                              style={{ fontSize: '12px', padding: '2px 10px' }}
                              onClick={() => {
                                setFlatFilter({ buildingId: String(b.id), status: '', search: '' });
                                setTab('flats');
                              }}
                            >
                              Flats
                            </button>
                            <button
                              type="button"
                              className="btn btn-xs btn-outline-secondary rounded-pill"
                              style={{ fontSize: '12px', padding: '2px 10px' }}
                              onClick={() => {
                                setMatFilter({ buildingId: String(b.id), category: '', lowStockOnly: false, search: '' });
                                setTab('materials');
                              }}
                            >
                              Materials
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Low Stock Alerts */}
            <div className="col-lg-4">
              <div className="glass-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold font-serif mb-0">
                    <i className="bi bi-exclamation-triangle-fill text-danger me-2" />Low Stock Alerts
                  </h5>
                  <button
                    className="btn btn-sm btn-outline-danger rounded-pill px-3"
                    onClick={() => {
                      setMatFilter({ buildingId: '', category: '', lowStockOnly: true, search: '' });
                      setTab('materials');
                    }}
                  >
                    View All
                  </button>
                </div>

                {(matSum.lowStockItems || []).length === 0 ? (
                  <p className="text-muted small mb-0">All construction materials are above minimum reorder thresholds.</p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {matSum.lowStockItems.map((item) => (
                      <div key={item.id} className="p-3 rounded-3 bg-body border border-danger border-opacity-25">
                        <div className="d-flex justify-content-between align-items-start gap-2">
                          <div>
                            <div className="fw-bold small">{item.materialName}</div>
                            <small className="text-muted d-block">{item.buildingName}</small>
                          </div>
                          <span className="badge bg-danger">
                            {item.quantityInStock} / {item.reorderLevel} {item.unit}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-success rounded-pill mt-2 w-100"
                          onClick={() =>
                            handleAdjustStock(
                              { id: item.id, materialName: item.materialName, unit: item.unit },
                              'add',
                              item.reorderLevel > 0 ? Math.ceil(Number(item.reorderLevel)) : 50
                            )
                          }
                        >
                          <i className="bi bi-plus-circle me-1" />Quick Restock
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ==================== 2. BUILDINGS INVENTORY ==================== */}
      {tab === 'projects' && (
        <div className="glass-card p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h5 className="fw-bold font-serif mb-0">Buildings Inventory ({projects.length})</h5>
            <button type="button" className="btn btn-sm btn-success rounded-pill px-3" onClick={openCreateProject}>
              <i className="bi bi-plus-lg me-1" />Add Building
            </button>
          </div>
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr>
                  <th>Building</th>
                  <th>Category &amp; Specs</th>
                  <th>Status</th>
                  <th>Flats Inventory</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => {
                  const summary = buildingRows.find((r) => r.id === p.id);
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="d-flex align-items-center gap-3">
                          <img
                            src={p.primaryImage}
                            alt={p.name}
                            style={{ width: '56px', height: '42px', objectFit: 'cover' }}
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
                      <td className="small">
                        <div className="fw-semibold">{p.propertyType}</div>
                        <span className="text-muted">
                          {p.storied || '-'} {p.landSize ? `• ${p.landSize}` : ''}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-status-${p.statusText.toLowerCase()}`}>{p.statusText}</span>
                        {p.handoverDate && <div className="small text-muted mt-1">{p.handoverDate}</div>}
                      </td>
                      <td className="small">
                        {summary ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary rounded-pill"
                            onClick={() => {
                              setFlatFilter({ buildingId: String(p.id), status: '', search: '' });
                              setTab('flats');
                            }}
                          >
                            {summary.flatCount} Units ({summary.availableFlats} Open)
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="text-end">
                        <button className="btn btn-sm btn-outline-primary me-2 rounded-pill" onClick={() => openEditProject(p.id)}>
                          Edit
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger rounded-pill"
                          onClick={() => handleDeleteProject(p.id, p.name)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 3. FLATS INVENTORY ==================== */}
      {tab === 'flats' && (
        <div className="space-y-4">
          <div className="glass-card p-4 mb-4 projects-filter-bar">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h5 className="fw-bold font-serif mb-0">Flat Units ({filteredFlats.length})</h5>
                <small className="text-muted">
                  Click any flat tile in Floor Grid view or use Table view to assign buyers and change availability.
                </small>
              </div>
              <div className="d-flex flex-wrap align-items-center gap-2">
                <div className="btn-group btn-group-sm" role="group" aria-label="Flats View Mode">
                  <button
                    type="button"
                    className={`btn ${flatViewMode === 'grid' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setFlatViewMode('grid')}
                  >
                    <i className="bi bi-grid-3x3-gap me-1" />Floor Grid
                  </button>
                  <button
                    type="button"
                    className={`btn ${flatViewMode === 'table' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setFlatViewMode('table')}
                  >
                    <i className="bi bi-list-ul me-1" />Table
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary rounded-pill px-3"
                  onClick={() => {
                    setBulkFlatForm((prev) => ({
                      ...prev,
                      buildingId: flatFilter.buildingId || (projects[0]?.id ? String(projects[0].id) : ''),
                    }));
                    setShowBulkFlatForm((v) => !v);
                    setShowFlatForm(false);
                  }}
                >
                  <i className="bi bi-layers me-1" />Bulk Generate Floors
                </button>
                <button type="button" className="btn btn-sm btn-success rounded-pill px-3" onClick={() => openCreateFlat(flatFilter.buildingId)}>
                  <i className="bi bi-plus-lg me-1" />Add Flat
                </button>
              </div>
            </div>

            <div className="row g-3 align-items-center">
              <div className="col-12 col-md-4">
                <div className="projects-search-group">
                  <i className="bi bi-search text-muted" />
                  <input
                    type="text"
                    placeholder="Search unit no., floor, or allottee..."
                    value={flatFilter.search}
                    onChange={(e) => setFlatFilter({ ...flatFilter, search: e.target.value })}
                  />
                </div>
              </div>
              <div className="col-12 col-sm-6 col-md-4">
                <select
                  className="form-select"
                  value={flatFilter.buildingId}
                  onChange={(e) => setFlatFilter({ ...flatFilter, buildingId: e.target.value })}
                  aria-label="Filter by building"
                >
                  <option value="">All Buildings</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-sm-6 col-md-4">
                <select
                  className="form-select"
                  value={flatFilter.status}
                  onChange={(e) => setFlatFilter({ ...flatFilter, status: e.target.value })}
                  aria-label="Filter by availability status"
                >
                  <option value="">All Statuses</option>
                  <option value="Available">Available</option>
                  <option value="Reserved">Reserved</option>
                  <option value="Sold">Sold</option>
                  <option value="Landowner">Landowner Share</option>
                </select>
              </div>
            </div>
          </div>

          {showBulkFlatForm && (
            <form onSubmit={handleBulkCreateFlats} className="glass-card p-4 mb-4 border-primary">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <h5 className="fw-bold font-serif mb-0">Bulk Generate Building Floor Units</h5>
                  <small className="text-muted">Automatically generate A-1, B-1 ... A-8, B-8 across floors (existing units are safely kept).</small>
                </div>
                <button type="button" className="btn-close" onClick={() => setShowBulkFlatForm(false)} />
              </div>
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Building *</label>
                  <select
                    className="form-select"
                    required
                    value={bulkFlatForm.buildingId}
                    onChange={(e) => setBulkFlatForm({ ...bulkFlatForm, buildingId: e.target.value })}
                  >
                    <option value="">Select Building</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-6 col-md-2">
                  <label className="form-label small fw-semibold">From Floor</label>
                  <input type="number" min="0" max="35" className="form-control" value={bulkFlatForm.floorStart} onChange={(e) => setBulkFlatForm({ ...bulkFlatForm, floorStart: e.target.value })} />
                </div>
                <div className="col-6 col-md-2">
                  <label className="form-label small fw-semibold">To Floor</label>
                  <input type="number" min="0" max="35" className="form-control" value={bulkFlatForm.floorEnd} onChange={(e) => setBulkFlatForm({ ...bulkFlatForm, floorEnd: e.target.value })} />
                </div>
                <div className="col-6 col-md-2">
                  <label className="form-label small fw-semibold">Unit Series</label>
                  <input className="form-control" placeholder="A, B, C" value={bulkFlatForm.unitPrefixes} onChange={(e) => setBulkFlatForm({ ...bulkFlatForm, unitPrefixes: e.target.value })} required />
                </div>
                <div className="col-6 col-md-2">
                  <label className="form-label small fw-semibold">Landowner Units</label>
                  <input className="form-control" placeholder="e.g. C (opt)" value={bulkFlatForm.landownerPrefixes} onChange={(e) => setBulkFlatForm({ ...bulkFlatForm, landownerPrefixes: e.target.value })} />
                </div>
                <div className="col-4 col-md-2">
                  <label className="form-label small fw-semibold">Sq. Ft.</label>
                  <input type="number" className="form-control" value={bulkFlatForm.areaSqFt} onChange={(e) => setBulkFlatForm({ ...bulkFlatForm, areaSqFt: e.target.value })} />
                </div>
                <div className="col-4 col-md-2">
                  <label className="form-label small fw-semibold">Beds</label>
                  <input type="number" className="form-control" value={bulkFlatForm.bedrooms} onChange={(e) => setBulkFlatForm({ ...bulkFlatForm, bedrooms: e.target.value })} />
                </div>
                <div className="col-4 col-md-2">
                  <label className="form-label small fw-semibold">Baths</label>
                  <input type="number" className="form-control" value={bulkFlatForm.bathrooms} onChange={(e) => setBulkFlatForm({ ...bulkFlatForm, bathrooms: e.target.value })} />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label small fw-semibold">Facing</label>
                  <input className="form-control" value={bulkFlatForm.facing} onChange={(e) => setBulkFlatForm({ ...bulkFlatForm, facing: e.target.value })} />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label small fw-semibold">Unit Type</label>
                  <select className="form-select" value={bulkFlatForm.unitType} onChange={(e) => setBulkFlatForm({ ...bulkFlatForm, unitType: e.target.value })}>
                    <option value="Residential">Residential</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Mix">Mix</option>
                  </select>
                </div>
                <div className="col-12 d-flex gap-2">
                  <button type="submit" className="btn btn-primary rounded-pill px-4 fw-semibold">Generate Units</button>
                  <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setShowBulkFlatForm(false)}>Cancel</button>
                </div>
              </div>
            </form>
          )}

          {showFlatForm && (
            <form onSubmit={handleSaveFlat} className="glass-card p-4 mb-4 border-primary">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold font-serif mb-0">{editingFlatId ? 'Edit Flat Unit' : 'Add New Flat Unit'}</h5>
                <button type="button" className="btn-close" onClick={() => setShowFlatForm(false)} />
              </div>
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Building *</label>
                  <select
                    className="form-select"
                    required
                    value={flatForm.buildingId}
                    onChange={(e) => setFlatForm({ ...flatForm, buildingId: e.target.value })}
                  >
                    <option value="">Select Building</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-6 col-md-2">
                  <label className="form-label small fw-semibold">Unit No. *</label>
                  <input
                    className="form-control"
                    placeholder="e.g. A-4"
                    required
                    value={flatForm.unitNumber}
                    onChange={(e) => setFlatForm({ ...flatForm, unitNumber: e.target.value })}
                  />
                </div>
                <div className="col-6 col-md-2">
                  <label className="form-label small fw-semibold">Floor *</label>
                  <input
                    className="form-control"
                    placeholder="e.g. 4th Floor"
                    required
                    value={flatForm.floorLabel}
                    onChange={(e) => setFlatForm({ ...flatForm, floorLabel: e.target.value })}
                  />
                </div>
                <div className="col-6 col-md-2">
                  <label className="form-label small fw-semibold">Unit Type</label>
                  <select
                    className="form-select"
                    value={flatForm.unitType}
                    onChange={(e) => setFlatForm({ ...flatForm, unitType: e.target.value })}
                  >
                    <option value="Residential">Residential</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Mix">Mix</option>
                  </select>
                </div>
                <div className="col-6 col-md-2">
                  <label className="form-label small fw-semibold">Area (Sq. Ft.)</label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="1100"
                    value={flatForm.areaSqFt}
                    onChange={(e) => setFlatForm({ ...flatForm, areaSqFt: e.target.value })}
                  />
                </div>

                <div className="col-4 col-md-2">
                  <label className="form-label small fw-semibold">Beds</label>
                  <input
                    type="number"
                    className="form-control"
                    value={flatForm.bedrooms}
                    onChange={(e) => setFlatForm({ ...flatForm, bedrooms: e.target.value })}
                  />
                </div>
                <div className="col-4 col-md-2">
                  <label className="form-label small fw-semibold">Baths</label>
                  <input
                    type="number"
                    className="form-control"
                    value={flatForm.bathrooms}
                    onChange={(e) => setFlatForm({ ...flatForm, bathrooms: e.target.value })}
                  />
                </div>
                <div className="col-4 col-md-2">
                  <label className="form-label small fw-semibold">Balconies</label>
                  <input
                    type="number"
                    className="form-control"
                    value={flatForm.balconies}
                    onChange={(e) => setFlatForm({ ...flatForm, balconies: e.target.value })}
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label small fw-semibold">Facing</label>
                  <input
                    className="form-control"
                    placeholder="East Facing"
                    value={flatForm.facing}
                    onChange={(e) => setFlatForm({ ...flatForm, facing: e.target.value })}
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label small fw-semibold">Status</label>
                  <select
                    className="form-select"
                    value={flatForm.availabilityStatus}
                    onChange={(e) => setFlatForm({ ...flatForm, availabilityStatus: e.target.value })}
                  >
                    <option value="Available">Available</option>
                    <option value="Reserved">Reserved</option>
                    <option value="Sold">Sold</option>
                    <option value="Landowner">Landowner</option>
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Allottee / Buyer Name</label>
                  <input
                    className="form-control"
                    placeholder="Buyer or Landowner name"
                    value={flatForm.allotteeName}
                    onChange={(e) => setFlatForm({ ...flatForm, allotteeName: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Allottee Phone</label>
                  <input
                    className="form-control"
                    placeholder="+880 17..."
                    value={flatForm.allotteePhone}
                    onChange={(e) => setFlatForm({ ...flatForm, allotteePhone: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Notes</label>
                  <input
                    className="form-control"
                    placeholder="Remarks / allotment notes"
                    value={flatForm.notes}
                    onChange={(e) => setFlatForm({ ...flatForm, notes: e.target.value })}
                  />
                </div>
                <div className="col-12 d-flex gap-2">
                  <button type="submit" className="btn btn-primary rounded-pill px-4 fw-semibold">
                    {editingFlatId ? 'Update Flat' : 'Save Flat Unit'}
                  </button>
                  <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setShowFlatForm(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          )}

          {flatViewMode === 'grid' ? (
            <div className="d-flex flex-column gap-4">
              {flatsByBuilding.length === 0 ? (
                <div className="glass-card p-5 text-center text-muted">
                  No flat units match your filters. Use &quot;Bulk Generate Floors&quot; to set up units quickly.
                </div>
              ) : (
                flatsByBuilding.map((bGroup) => (
                  <div key={bGroup.buildingName} className="glass-card p-4">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
                      <h5 className="fw-bold font-serif mb-0">{bGroup.buildingName}</h5>
                      <div className="d-flex flex-wrap gap-2 small">
                        <span className="badge bg-success">Available</span>
                        <span className="badge bg-warning text-dark">Reserved</span>
                        <span className="badge bg-primary">Sold</span>
                        <span className="badge bg-info text-dark">Landowner</span>
                      </div>
                    </div>
                    <div className="d-flex flex-column gap-2">
                      {bGroup.floors.map(([floorLabel, units]) => (
                        <div key={floorLabel} className="row g-2 align-items-center py-1 border-bottom border-opacity-10">
                          <div className="col-12 col-md-2 small fw-bold text-muted">{floorLabel}</div>
                          <div className="col-12 col-md-10 d-flex flex-wrap gap-2">
                            {units.map((f) => {
                              const badgeCls = FLAT_BADGE[f.availabilityStatus] || 'bg-secondary';
                              return (
                                <button
                                  key={f.id}
                                  type="button"
                                  onClick={() => openEditFlat(f)}
                                  className="btn btn-sm text-start border rounded-3 p-2"
                                  style={{ minWidth: '150px', background: 'var(--bg-card)' }}
                                  title="Click to edit unit or assign buyer"
                                >
                                  <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                                    <span className="fw-bold">{f.unitNumber}</span>
                                    <span className={`badge ${badgeCls}`} style={{ fontSize: '0.68rem' }}>{f.availabilityStatus}</span>
                                  </div>
                                  <div className="text-muted" style={{ fontSize: '0.74rem' }}>
                                    {f.areaSqFt ? `${f.areaSqFt} Sq.Ft.` : f.unitType}
                                  </div>
                                  <div className="text-truncate small fw-semibold mt-1" style={{ maxWidth: '140px', fontSize: '0.75rem' }}>
                                    {f.allotteeName || <span className="text-muted fw-normal">Unassigned</span>}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
          <div className="glass-card p-4">
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Unit &amp; Floor</th>
                    <th>Building</th>
                    <th>Specs</th>
                    <th>Status</th>
                    <th>Buyer / Allottee</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFlats.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center text-muted py-4">
                        No flat units match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredFlats.map((f) => (
                      <tr key={f.id}>
                        <td>
                          <div className="fw-bold">{f.unitNumber}</div>
                          <small className="text-muted">{f.floorLabel}</small>
                        </td>
                        <td>
                          <div className="fw-semibold">{f.buildingName}</div>
                          <span className="badge bg-secondary bg-opacity-10 text-body border small">{f.unitType}</span>
                        </td>
                        <td className="small">
                          <div className="fw-semibold">{f.areaSqFt ? `${f.areaSqFt} Sq. Ft.` : '—'}</div>
                          <span className="text-muted">
                            {f.bedrooms ? `${f.bedrooms}B` : ''}
                            {f.bathrooms ? ` · ${f.bathrooms}Bath` : ''}
                            {f.facing ? ` · ${f.facing}` : ''}
                          </span>
                        </td>
                        <td style={{ minWidth: '130px' }}>
                          <select
                            className={`form-select form-select-sm fw-semibold ${
                              f.availabilityStatus === 'Available'
                                ? 'border-success text-success'
                                : f.availabilityStatus === 'Sold'
                                ? 'border-primary text-primary'
                                : f.availabilityStatus === 'Reserved'
                                ? 'border-warning'
                                : 'border-info'
                            }`}
                            aria-label={`Change status for ${f.unitNumber}`}
                            value={f.availabilityStatus}
                            onChange={(e) => handleQuickFlatStatus(f, e.target.value)}
                          >
                            <option value="Available">Available</option>
                            <option value="Reserved">Reserved</option>
                            <option value="Sold">Sold</option>
                            <option value="Landowner">Landowner</option>
                          </select>
                        </td>
                        <td className="small">
                          <div>{f.allotteeName || <span className="text-muted">—</span>}</div>
                          {f.allotteePhone && <small className="text-muted">{f.allotteePhone}</small>}
                        </td>
                        <td className="text-end">
                          <button className="btn btn-sm btn-outline-primary rounded-pill me-2" onClick={() => openEditFlat(f)}>
                            Edit
                          </button>
                          <button className="btn btn-sm btn-outline-danger rounded-pill" onClick={() => handleDeleteFlat(f)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          )}
        </div>
      )}

      {/* ==================== 4. BUILDING MATERIALS INVENTORY ==================== */}
      {tab === 'materials' && (
        <div>
          <div className="glass-card p-4 mb-4 projects-filter-bar">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h5 className="fw-bold font-serif mb-0">Building Materials Inventory ({filteredMaterials.length})</h5>
                <small className="text-muted">
                  Track cement, steel rods, sand, bricks, stone chips, finishing items, and site stock thresholds.
                </small>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-success rounded-pill px-3"
                onClick={() => openCreateMaterial(matFilter.buildingId)}
              >
                <i className="bi bi-plus-lg me-1" />Add Material
              </button>
            </div>

            <div className="row g-3 align-items-center">
              <div className="col-12 col-md-4">
                <div className="projects-search-group">
                  <i className="bi bi-search text-muted" />
                  <input
                    type="text"
                    placeholder="Search material, supplier, or store..."
                    value={matFilter.search}
                    onChange={(e) => setMatFilter({ ...matFilter, search: e.target.value })}
                  />
                </div>
              </div>
              <div className="col-6 col-md-3">
                <select
                  className="form-select"
                  value={matFilter.buildingId}
                  onChange={(e) => setMatFilter({ ...matFilter, buildingId: e.target.value })}
                >
                  <option value="">All Sites &amp; Warehouse</option>
                  <option value="0">Central Warehouse Only</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-6 col-md-3">
                <select
                  className="form-select"
                  value={matFilter.category}
                  onChange={(e) => setMatFilter({ ...matFilter, category: e.target.value })}
                >
                  <option value="">All Categories</option>
                  {Array.from(new Set([...MATERIAL_CATEGORIES, ...materialCategories])).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-md-2">
                <button
                  type="button"
                  className={`btn w-100 rounded-3 fw-semibold ${
                    matFilter.lowStockOnly ? 'btn-danger' : 'btn-outline-danger'
                  }`}
                  style={{ minHeight: '44px' }}
                  onClick={() => setMatFilter({ ...matFilter, lowStockOnly: !matFilter.lowStockOnly })}
                >
                  <i className="bi bi-exclamation-triangle me-1" />Low Stock
                </button>
              </div>
            </div>
          </div>

          {showMatForm && (
            <form onSubmit={handleSaveMaterial} className="glass-card p-4 mb-4 border-primary">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold font-serif mb-0">
                  {editingMatId ? 'Edit Material Item' : 'Add Building Material'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowMatForm(false)} />
              </div>
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Material Name *</label>
                  <input
                    className="form-control"
                    placeholder="e.g. Portland Composite Cement"
                    required
                    value={matForm.materialName}
                    onChange={(e) => setMatForm({ ...matForm, materialName: e.target.value })}
                  />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label small fw-semibold">Category</label>
                  <select
                    className="form-select"
                    value={matForm.category}
                    onChange={(e) => setMatForm({ ...matForm, category: e.target.value })}
                  >
                    {MATERIAL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label small fw-semibold">Assigned Building / Site</label>
                  <select
                    className="form-select"
                    value={matForm.buildingId}
                    onChange={(e) => setMatForm({ ...matForm, buildingId: e.target.value })}
                  >
                    <option value="">Central Warehouse</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-4 col-md-2">
                  <label className="form-label small fw-semibold">Unit *</label>
                  <input
                    className="form-control"
                    placeholder="Bags / Tons / CFT"
                    required
                    value={matForm.unit}
                    onChange={(e) => setMatForm({ ...matForm, unit: e.target.value })}
                  />
                </div>

                <div className="col-4 col-md-2">
                  <label className="form-label small fw-semibold">Current Stock *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-control"
                    required
                    value={matForm.quantityInStock}
                    onChange={(e) => setMatForm({ ...matForm, quantityInStock: e.target.value })}
                  />
                </div>
                <div className="col-4 col-md-2">
                  <label className="form-label small fw-semibold">Min Reorder Level</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-control"
                    value={matForm.reorderLevel}
                    onChange={(e) => setMatForm({ ...matForm, reorderLevel: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Supplier</label>
                  <input
                    className="form-control"
                    placeholder="Vendor / Dealer name"
                    value={matForm.supplierName}
                    onChange={(e) => setMatForm({ ...matForm, supplierName: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Storage Location</label>
                  <input
                    className="form-control"
                    placeholder="e.g. Site Shed B"
                    value={matForm.storageLocation}
                    onChange={(e) => setMatForm({ ...matForm, storageLocation: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Notes</label>
                  <input
                    className="form-control"
                    placeholder="Batch remarks or procurement notes"
                    value={matForm.notes}
                    onChange={(e) => setMatForm({ ...matForm, notes: e.target.value })}
                  />
                </div>
                <div className="col-12 d-flex gap-2">
                  <button type="submit" className="btn btn-primary rounded-pill px-4 fw-semibold">
                    {editingMatId ? 'Update Material' : 'Save Material'}
                  </button>
                  <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setShowMatForm(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="glass-card p-4">
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Site / Storage</th>
                    <th>Current Stock</th>
                    <th>Stock In / Issue</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMaterials.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center text-muted py-4">
                        No materials match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredMaterials.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <div className="fw-bold">{m.materialName}</div>
                          <span className="badge bg-secondary bg-opacity-10 text-body border small">{m.category}</span>
                          {m.supplierName && <small className="text-muted ms-2">{m.supplierName}</small>}
                        </td>
                        <td className="small">
                          <div className="fw-semibold">{m.buildingName}</div>
                          {m.storageLocation && <span className="text-muted">{m.storageLocation}</span>}
                        </td>
                        <td>
                          <div className="fw-bold fs-6">
                            {m.quantityInStock} <span className="small fw-normal text-muted">{m.unit}</span>
                          </div>
                          {m.quantityInStock <= 0 ? (
                            <span className="badge bg-danger">Out of Stock</span>
                          ) : m.isLowStock ? (
                            <span className="badge bg-warning text-dark">Low Stock (Min {m.reorderLevel})</span>
                          ) : (
                            <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25">
                              In Stock
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="d-inline-flex align-items-center gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger rounded-pill px-2"
                              title="Issue / Consume Stock"
                              onClick={() => handleAdjustStock(m, 'consume')}
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="1"
                              step="any"
                              aria-label={`Adjust quantity for ${m.materialName}`}
                              className="form-control form-control-sm text-center"
                              style={{ width: '68px', height: '32px' }}
                              value={stockDeltaMap[m.id] ?? 10}
                              onChange={(e) => setStockDeltaMap({ ...stockDeltaMap, [m.id]: e.target.value })}
                            />
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-success rounded-pill px-2"
                              title="Receive / Restock"
                              onClick={() => handleAdjustStock(m, 'add')}
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="text-end">
                          <button className="btn btn-sm btn-outline-primary rounded-pill me-2" onClick={() => openEditMaterial(m)}>
                            Edit
                          </button>
                          <button className="btn btn-sm btn-outline-danger rounded-pill" onClick={() => handleDeleteMaterial(m)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 5. FINANCE & ACCOUNTING ==================== */}
      {tab === 'finance' && (
        <FinancePanel
          buildings={projects}
          showToast={handleFinanceToast}
        />
      )}

      {/* ==================== 5B. WEBSITE CMS (DYNAMIC CONTENT) ==================== */}
      {tab === 'content' && <CmsPanel />}

      {/* ==================== 6. INQUIRIES / LEADS ==================== */}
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
                      <small className="text-muted">
                        {l.emailAddress} &bull; {l.phoneNumber}
                      </small>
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

      {/* ==================== 6. BUILDING EDITOR ==================== */}
      {tab === 'editor' && (
        <form onSubmit={handleSaveProject} className="glass-card p-4">
          <h4 className="fw-bold font-serif mb-4">{editingId ? 'Edit Building' : 'Add New Building'}</h4>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Building / Project Name *</label>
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
              <input
                className="form-control"
                placeholder="Handover December 2026"
                value={form.handoverDate}
                onChange={(e) => setForm({ ...form, handoverDate: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Facing</label>
              <input className="form-control" placeholder="East Facing" value={form.facing} onChange={(e) => setForm({ ...form, facing: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Storied / Floors</label>
              <input className="form-control" placeholder="G+ 09 Floors" value={form.storied} onChange={(e) => setForm({ ...form, storied: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Land Size</label>
              <input className="form-control" placeholder="10 Katha" value={form.landSize} onChange={(e) => setForm({ ...form, landSize: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Apartment Size (Sq. Ft.)</label>
              <input
                className="form-control"
                placeholder="1470 Sq. Ft. | 1425 Sq. Ft."
                value={form.apartmentSize}
                onChange={(e) => setForm({ ...form, apartmentSize: e.target.value })}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Total Units</label>
              <input
                type="number"
                className="form-control"
                placeholder="27"
                value={form.totalUnits}
                onChange={(e) => setForm({ ...form, totalUnits: e.target.value })}
              />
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
                            openEditProject(editingId);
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
                            openEditProject(editingId);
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
                Save Building
              </button>
              <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setTab('projects')}>
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}
      </div>
    </div>
  );
}
