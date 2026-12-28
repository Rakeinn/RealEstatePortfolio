import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

const PAGE_TABS = [
  { id: 'Home', label: 'Home & Hero', icon: 'bi-house-door' },
  { id: 'About', label: 'About Us', icon: 'bi-info-circle' },
  { id: 'Contact', label: 'Contact & Office', icon: 'bi-telephone' },
  { id: 'Living', label: 'Recent Living', icon: 'bi-building-check' },
  { id: 'Footer', label: 'Branding & Footer', icon: 'bi-layout-text-window-reverse' },
];

export default function CmsPanel() {
  const { notify, refreshSiteContent } = useApp();
  const [contents, setContents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState('Home');
  const [search, setSearch] = useState('');

  // Edit modal state
  const [editingItem, setEditingItem] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);

  // Add new key modal state
  const [showAdd, setShowAdd] = useState(false);
  const [newKeyForm, setNewKeyForm] = useState({ pageName: 'Home', sectionKey: '', contentValue: '' });

  const loadContent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getContent();
      setContents(res.contents || []);
    } catch (err) {
      notify(err.message || 'Could not load website CMS keys.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contents.filter((c) => {
      if (c.pageName?.toLowerCase() !== activePage.toLowerCase()) return false;
      if (!q) return true;
      return (
        c.sectionKey?.toLowerCase().includes(q) ||
        c.contentValue?.toLowerCase().includes(q)
      );
    });
  }, [contents, activePage, search]);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    setSaving(true);
    try {
      await api.updateContent(editingItem.id, editValue);
      notify(`Updated ${editingItem.pageName}.${editingItem.sectionKey}`);
      setEditingItem(null);
      await loadContent();
      await refreshSiteContent();
    } catch (err) {
      notify(err.message || 'Failed to update content.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateKey = async (e) => {
    e.preventDefault();
    if (!newKeyForm.sectionKey.trim()) {
      notify('Section Key is required.', 'danger');
      return;
    }
    setSaving(true);
    try {
      await api.upsertContent({
        pageName: newKeyForm.pageName,
        sectionKey: newKeyForm.sectionKey.trim(),
        contentValue: newKeyForm.contentValue,
      });
      notify(`Saved ${newKeyForm.pageName}.${newKeyForm.sectionKey.trim()}`);
      setShowAdd(false);
      setActivePage(newKeyForm.pageName);
      setNewKeyForm({ pageName: newKeyForm.pageName, sectionKey: '', contentValue: '' });
      await loadContent();
      await refreshSiteContent();
    } catch (err) {
      notify(err.message || 'Failed to create CMS key.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteKey = async (item) => {
    if (!window.confirm(`Delete content key "${item.pageName}.${item.sectionKey}"? Default fallback copy will show instead.`)) {
      return;
    }
    try {
      await api.deleteContent(item.id);
      notify(`Removed ${item.sectionKey}`, 'info');
      await loadContent();
      await refreshSiteContent();
    } catch (err) {
      notify(err.message || 'Failed to delete key.', 'danger');
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div>
          <span className="badge-editorial d-inline-block mb-1">Dynamic Content Engine</span>
          <h3 className="fw-bold font-serif mb-1">Edit Whole Website Content</h3>
          <p className="text-muted small mb-0">
            Update Home hero text, stats counters, About Us vision &amp; mission, Contact office details, and global footer copy live in Neon PostgreSQL.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary rounded-pill px-4 flex-shrink-0"
          onClick={() => {
            setNewKeyForm({ pageName: activePage, sectionKey: '', contentValue: '' });
            setShowAdd(true);
          }}
        >
          <i className="bi bi-plus-lg me-1" /> Add Content Key
        </button>
      </div>

      {/* Page Tabs & Search */}
      <div className="glass-card p-3 d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
        <div className="d-flex flex-wrap gap-2">
          {PAGE_TABS.map((t) => {
            const count = contents.filter((c) => c.pageName?.toLowerCase() === t.id.toLowerCase()).length;
            return (
              <button
                key={t.id}
                type="button"
                className={`btn btn-sm rounded-pill px-3 ${activePage === t.id ? 'btn-primary' : 'btn-outline-secondary'}`}
                onClick={() => setActivePage(t.id)}
              >
                <i className={`bi ${t.icon} me-1`} />
                {t.label} ({count})
              </button>
            );
          })}
        </div>
        <div style={{ minWidth: '220px' }}>
          <input
            type="search"
            className="form-control form-control-sm"
            placeholder="Filter keys or text..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Keys Table */}
      <div className="glass-card p-0 overflow-hidden">
        {loading ? (
          <div className="p-5 text-center text-muted">Loading website CMS content...</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th style={{ width: '240px' }}>Section Key</th>
                  <th>Live Website Copy / Value</th>
                  <th className="text-end" style={{ width: '160px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="text-center py-5 text-muted">
                      No CMS keys found for {activePage}.
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <span className="badge bg-secondary-subtle text-body border font-monospace">
                          {c.sectionKey}
                        </span>
                      </td>
                      <td>
                        <div className="small text-muted" style={{ maxHeight: '72px', overflow: 'hidden' }}>
                          {c.contentValue}
                        </div>
                      </td>
                      <td className="text-end text-nowrap">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary rounded-pill px-3 me-1"
                          onClick={() => {
                            setEditingItem(c);
                            setEditValue(c.contentValue || '');
                          }}
                        >
                          <i className="bi bi-pencil-square me-1" /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger rounded-circle"
                          style={{ width: '32px', height: '32px', padding: 0 }}
                          title="Delete key"
                          onClick={() => handleDeleteKey(c)}
                        >
                          <i className="bi bi-trash" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingItem && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(10, 14, 24, 0.72)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <form
              className="modal-content glass-card"
              style={{ backgroundColor: 'var(--bg-body)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' }}
              onSubmit={handleSaveEdit}
            >
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">
                  Edit {editingItem.pageName} &mdash; <span className="font-monospace">{editingItem.sectionKey}</span>
                </h5>
                <button type="button" className="btn-close" onClick={() => setEditingItem(null)} aria-label="Close" />
              </div>
              <div className="modal-body p-4">
                <label className="form-label fw-semibold small">Content Value (Text or HTML)</label>
                <textarea
                  className="form-control"
                  rows={6}
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  required
                />
              </div>
              <div className="modal-footer border-top">
                <button type="button" className="btn btn-outline-secondary rounded-pill" onClick={() => setEditingItem(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary rounded-pill px-4" disabled={saving}>
                  {saving ? 'Saving...' : 'Save & Publish Live'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Key Modal */}
      {showAdd && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(10, 14, 24, 0.72)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-dialog-centered">
            <form
              className="modal-content glass-card"
              style={{ backgroundColor: 'var(--bg-body)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' }}
              onSubmit={handleCreateKey}
            >
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">Add Dynamic Content Key</h5>
                <button type="button" className="btn-close" onClick={() => setShowAdd(false)} aria-label="Close" />
              </div>
              <div className="modal-body p-4 d-flex flex-column gap-3">
                <div>
                  <label className="form-label fw-semibold small">Target Page *</label>
                  <select
                    className="form-select"
                    value={newKeyForm.pageName}
                    onChange={(e) => setNewKeyForm({ ...newKeyForm, pageName: e.target.value })}
                  >
                    {PAGE_TABS.map((t) => (
                      <option key={t.id} value={t.id}>{t.id} — {t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label fw-semibold small">Section Key *</label>
                  <input
                    type="text"
                    className="form-control font-monospace"
                    placeholder="e.g. Hero_Title or Office_Phone"
                    value={newKeyForm.sectionKey}
                    onChange={(e) => setNewKeyForm({ ...newKeyForm, sectionKey: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label fw-semibold small">Content Value *</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    value={newKeyForm.contentValue}
                    onChange={(e) => setNewKeyForm({ ...newKeyForm, contentValue: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer border-top">
                <button type="button" className="btn btn-outline-secondary rounded-pill" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary rounded-pill px-4" disabled={saving}>
                  {saving ? 'Saving...' : 'Create & Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
