import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import PdfExportBar from './PdfExportBar';

const CATEGORY_META = {
  Payable: { label: 'Contractors & Payables', short: 'Payable', creditLabel: 'Billed (Cr)', debitLabel: 'Paid (Dr)', badge: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle' },
  Investment: { label: 'Investor Capital', short: 'Investment', creditLabel: 'Invested (Cr)', debitLabel: 'Withdrawn (Dr)', badge: 'bg-primary-subtle text-primary-emphasis border border-primary-subtle' },
  InvestmentProfit: { label: 'Profit of Investment', short: 'Profit Share', creditLabel: 'Declared (Cr)', debitLabel: 'Paid (Dr)', badge: 'bg-info-subtle text-info-emphasis border border-info-subtle' },
  DirectorCapital: { label: 'Director Share Capital', short: 'Director Capital', creditLabel: 'Capital (Cr)', debitLabel: 'Drawings (Dr)', badge: 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle' },
  Salary: { label: 'Staff Salary & Allowances', short: 'Salary', creditLabel: 'Accrued (Cr)', debitLabel: 'Paid (Dr)', badge: 'bg-success-subtle text-success-emphasis border border-success-subtle' },
  Receivable: { label: 'Client Receivables', short: 'Receivable', creditLabel: 'Receivable (Cr)', debitLabel: 'Collected (Dr)', badge: 'bg-dark-subtle text-body border border-secondary-subtle' },
};

const formatBdt = (value) => {
  const num = Number(value || 0);
  const abs = Math.abs(num);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-৳ ${formatted}` : `৳ ${formatted}`;
};

const formatDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const toDateInput = (iso) => {
  if (!iso) return new Date().toISOString().slice(0, 10);
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
};

const emptyAccountForm = {
  id: null,
  accountCode: '',
  accountName: '',
  category: 'Payable',
  company: 'Recent Living Ltd',
  buildingId: '',
  designationOrWork: '',
  phone: '',
  fiscalPeriod: '2025-2026',
  notes: '',
  isActive: true,
  openingCredit: '',
  openingDebit: '',
};

const emptyVoucherForm = {
  id: null,
  accountId: '',
  buildingId: '',
  entryDate: new Date().toISOString().slice(0, 10),
  voucherNo: '',
  description: '',
  paymentMethod: 'Cash',
  side: 'debit', // 'credit' or 'debit'
  amount: '',
  notes: '',
};

export default function FinancePanel({ buildings = [], showToast }) {
  const [subView, setSubView] = useState('ledgers'); // 'ledgers' | 'vouchers' | 'projects'
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);

  // Filters
  const [filterCompany, setFilterCompany] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterBuildingId, setFilterBuildingId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [hideZero, setHideZero] = useState(false);

  // Selected Account Ledger Drawer / Detail
  const [selectedLedger, setSelectedLedger] = useState(null);
  const [loadingLedger, setLoadingLedger] = useState(false);

  // Forms
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountForm, setAccountForm] = useState(emptyAccountForm);
  const [savingAccount, setSavingAccount] = useState(false);

  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [voucherForm, setVoucherForm] = useState(emptyVoucherForm);
  const [savingVoucher, setSavingVoucher] = useState(false);

  const loadFinanceData = useCallback(async () => {
    setLoading(true);
    try {
      const [sumData, accData, txData] = await Promise.all([
        api.getFinanceSummary({
          company: filterCompany || undefined,
          buildingId: filterBuildingId || undefined,
        }),
        api.getFinanceAccounts({
          category: filterCategory || undefined,
          company: filterCompany || undefined,
          buildingId: filterBuildingId || undefined,
          search: searchTerm || undefined,
          onlyNonZero: hideZero || undefined,
        }),
        api.getFinanceTransactions({
          category: filterCategory || undefined,
          company: filterCompany || undefined,
          buildingId: filterBuildingId || undefined,
          search: searchTerm || undefined,
        }),
      ]);
      setSummary(sumData);
      setAccounts(accData || []);
      setTransactions(txData || []);
    } catch (err) {
      showToast?.(err.message || 'Failed to load accounting data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [filterCompany, filterCategory, filterBuildingId, searchTerm, hideZero, showToast]);

  useEffect(() => {
    loadFinanceData();
  }, [loadFinanceData]);

  const openLedgerDetail = async (accountId) => {
    setLoadingLedger(true);
    try {
      const data = await api.getFinanceAccountLedger(accountId);
      setSelectedLedger(data);
    } catch (err) {
      showToast?.(err.message || 'Failed to load account ledger.', 'error');
    } finally {
      setLoadingLedger(false);
    }
  };

  const openCreateAccount = () => {
    setAccountForm({
      ...emptyAccountForm,
      category: filterCategory || 'Payable',
      company: filterCompany || 'Recent Living Ltd',
      buildingId: filterBuildingId || '',
    });
    setShowAccountModal(true);
  };

  const openEditAccount = (acc) => {
    setAccountForm({
      id: acc.id,
      accountCode: acc.accountCode || '',
      accountName: acc.accountName || '',
      category: acc.category || 'Payable',
      company: acc.company || 'Recent Living Ltd',
      buildingId: acc.buildingId ? String(acc.buildingId) : '',
      designationOrWork: acc.designationOrWork || '',
      phone: acc.phone || '',
      fiscalPeriod: acc.fiscalPeriod || '2025-2026',
      notes: acc.notes || '',
      isActive: acc.isActive !== false,
      openingCredit: '',
      openingDebit: '',
    });
    setShowAccountModal(true);
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    if (!accountForm.accountName.trim()) {
      showToast?.('Account name is required.', 'error');
      return;
    }
    setSavingAccount(true);
    try {
      const payload = {
        accountCode: accountForm.accountCode.trim() || null,
        accountName: accountForm.accountName.trim(),
        category: accountForm.category,
        company: accountForm.company,
        buildingId: accountForm.buildingId ? Number(accountForm.buildingId) : null,
        designationOrWork: accountForm.designationOrWork.trim() || null,
        phone: accountForm.phone.trim() || null,
        fiscalPeriod: accountForm.fiscalPeriod.trim() || '2025-2026',
        notes: accountForm.notes.trim() || null,
        isActive: accountForm.isActive,
        openingCredit: accountForm.openingCredit ? Number(accountForm.openingCredit) : null,
        openingDebit: accountForm.openingDebit ? Number(accountForm.openingDebit) : null,
      };
      if (accountForm.id) {
        await api.updateFinanceAccount(accountForm.id, payload);
        showToast?.('Ledger account updated.');
      } else {
        await api.createFinanceAccount(payload);
        showToast?.('Ledger account created.');
      }
      setShowAccountModal(false);
      await loadFinanceData();
      if (selectedLedger?.account?.id === accountForm.id) {
        openLedgerDetail(accountForm.id);
      }
    } catch (err) {
      showToast?.(err.message || 'Could not save account.', 'error');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleDeleteAccount = async (acc) => {
    if (!window.confirm(`Delete ledger "${acc.accountName}" and all its ${acc.transactionCount} voucher entries?`)) {
      return;
    }
    try {
      await api.deleteFinanceAccount(acc.id);
      showToast?.('Ledger account deleted.');
      if (selectedLedger?.account?.id === acc.id) {
        setSelectedLedger(null);
      }
      await loadFinanceData();
    } catch (err) {
      showToast?.(err.message || 'Failed to delete ledger account.', 'error');
    }
  };

  const openCreateVoucher = (presetAccount = null, presetSide = 'debit') => {
    setVoucherForm({
      ...emptyVoucherForm,
      accountId: presetAccount ? String(presetAccount.id) : (accounts[0]?.id ? String(accounts[0].id) : ''),
      buildingId: presetAccount?.buildingId ? String(presetAccount.buildingId) : (filterBuildingId || ''),
      side: presetSide,
    });
    setShowVoucherModal(true);
  };

  const openEditVoucher = (tx) => {
    const isCredit = Number(tx.creditAmount || 0) >= Number(tx.debitAmount || 0);
    setVoucherForm({
      id: tx.id,
      accountId: String(tx.accountId),
      buildingId: tx.buildingId ? String(tx.buildingId) : '',
      entryDate: toDateInput(tx.entryDate),
      voucherNo: tx.voucherNo || '',
      description: tx.description || '',
      paymentMethod: tx.paymentMethod || 'Cash',
      side: isCredit ? 'credit' : 'debit',
      amount: String(isCredit ? tx.creditAmount : tx.debitAmount),
      notes: tx.notes || '',
    });
    setShowVoucherModal(true);
  };

  const handleSaveVoucher = async (e) => {
    e.preventDefault();
    const numericAmount = Number(voucherForm.amount);
    if (!voucherForm.accountId) {
      showToast?.('Select a ledger account.', 'error');
      return;
    }
    if (!voucherForm.description.trim()) {
      showToast?.('Voucher description is required.', 'error');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      showToast?.('Enter a positive amount.', 'error');
      return;
    }

    setSavingVoucher(true);
    try {
      const payload = {
        accountId: Number(voucherForm.accountId),
        buildingId: voucherForm.buildingId ? Number(voucherForm.buildingId) : null,
        entryDate: voucherForm.entryDate ? new Date(`${voucherForm.entryDate}T12:00:00Z`).toISOString() : null,
        voucherNo: voucherForm.voucherNo.trim() || null,
        description: voucherForm.description.trim(),
        paymentMethod: voucherForm.paymentMethod,
        creditAmount: voucherForm.side === 'credit' ? numericAmount : 0,
        debitAmount: voucherForm.side === 'debit' ? numericAmount : 0,
        notes: voucherForm.notes.trim() || null,
      };
      if (voucherForm.id) {
        await api.updateFinanceTransaction(voucherForm.id, payload);
        showToast?.('Voucher entry updated.');
      } else {
        await api.createFinanceTransaction(payload);
        showToast?.('Voucher entry recorded.');
      }
      setShowVoucherModal(false);
      await loadFinanceData();
      if (selectedLedger?.account?.id) {
        openLedgerDetail(selectedLedger.account.id);
      }
    } catch (err) {
      showToast?.(err.message || 'Could not save voucher.', 'error');
    } finally {
      setSavingVoucher(false);
    }
  };

  const handleDeleteVoucher = async (tx) => {
    if (!window.confirm(`Delete voucher ${tx.voucherNo || ''} (${tx.description})?`)) {
      return;
    }
    try {
      await api.deleteFinanceTransaction(tx.id);
      showToast?.('Voucher entry removed.');
      await loadFinanceData();
      if (selectedLedger?.account?.id) {
        openLedgerDetail(selectedLedger.account.id);
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to delete voucher.', 'error');
    }
  };

  const categoryCards = useMemo(() => {
    if (!summary?.categories) return [];
    return summary.categories;
  }, [summary]);

  const getCategoryBalanceTag = (cat, balance) => {
    if (balance === 0) return { text: 'Settled', cls: 'bg-secondary-subtle text-secondary-emphasis' };
    if (cat === 'Payable') {
      return balance > 0
        ? { text: 'Payable Due', cls: 'bg-danger-subtle text-danger-emphasis' }
        : { text: 'Advance Paid', cls: 'bg-success-subtle text-success-emphasis' };
    }
    if (cat === 'Salary') {
      return balance > 0
        ? { text: 'Salary Due', cls: 'bg-warning-subtle text-warning-emphasis' }
        : { text: 'Advance Given', cls: 'bg-info-subtle text-info-emphasis' };
    }
    if (cat === 'Investment' || cat === 'DirectorCapital') {
      return { text: 'Active Capital', cls: 'bg-primary-subtle text-primary-emphasis' };
    }
    if (cat === 'InvestmentProfit') {
      return balance > 0
        ? { text: 'Profit Payable', cls: 'bg-warning-subtle text-warning-emphasis' }
        : { text: 'Settled', cls: 'bg-success-subtle text-success-emphasis' };
    }
    return balance > 0
      ? { text: 'Open', cls: 'bg-info-subtle text-info-emphasis' }
      : { text: 'Cleared', cls: 'bg-success-subtle text-success-emphasis' };
  };

  return (
    <div className="d-flex flex-column gap-4">
      {/* Header & Action Bar */}
      <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
        <div>
          <span className="section-eyebrow">Accounting &amp; Ledgers</span>
          <h2 className="fw-bold mb-1">Finance &amp; Accounting Management</h2>
          <p className="text-muted small mb-0">
            Unified books for Recent Living Ltd &amp; Recent Properties Ltd — Contractor Payables, Investor Capital, Profit Share, Director Equity &amp; Payroll.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline-primary rounded-pill px-3" onClick={openCreateAccount}>
            <i className="bi bi-journal-plus me-1"></i> New Ledger Account
          </button>
          <button
            type="button"
            className="btn btn-primary rounded-pill px-3"
            onClick={() => openCreateVoucher(selectedLedger?.account || null, 'debit')}
            disabled={accounts.length === 0}
          >
            <i className="bi bi-receipt-cutoff me-1"></i> Record Voucher
          </button>
        </div>
      </div>

      {/* Finance PDF Export Toolbar (Monthly / Yearly / All Together) */}
      <PdfExportBar
        label="Finance & Accounting PDF"
        notify={showToast}
        buildUrl={({ period, year, month }) =>
          api.getFinanceReportPdfUrl({
            period,
            year,
            month,
            company: filterCompany || undefined,
            category: filterCategory || undefined,
            buildingId: filterBuildingId || undefined,
          })
        }
      />

      {/* Category Summary KPI Cards */}
      <div className="row g-3">
        {categoryCards.map((cat) => {
          const meta = CATEGORY_META[cat.category] || { label: cat.category, creditLabel: 'Credit', debitLabel: 'Debit', badge: 'bg-secondary-subtle' };
          const isSelected = filterCategory === cat.category;
          return (
            <div className="col-12 col-sm-6 col-xl-4" key={cat.category}>
              <button
                type="button"
                onClick={() => setFilterCategory(isSelected ? '' : cat.category)}
                className={`w-100 text-start glass-card p-3 h-100 border transition-all ${isSelected ? 'border-primary shadow-sm' : ''}`}
                style={{ cursor: 'pointer' }}
              >
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <span className={`badge rounded-pill ${meta.badge}`}>{meta.label}</span>
                  <span className="small text-muted fw-semibold">{cat.accountCount} a/c</span>
                </div>
                <div className="fs-4 fw-bold mb-2">{formatBdt(cat.netBalance)}</div>
                <div className="d-flex justify-content-between small text-muted gap-2">
                  <span>{meta.creditLabel}: <strong className="text-body">{formatBdt(cat.totalCredit)}</strong></span>
                  <span>{meta.debitLabel}: <strong className="text-body">{formatBdt(cat.totalDebit)}</strong></span>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Global Filter Bar & View Switcher */}
      <div className="glass-card p-3">
        <div className="row g-2 align-items-center">
          <div className="col-12 col-md-4 col-lg-3">
            <div className="input-group">
              <span className="input-group-text bg-transparent"><i className="bi bi-search"></i></span>
              <input
                type="search"
                className="form-control"
                placeholder="Search party, code, voucher..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="col-6 col-md-3 col-lg-2">
            <select
              className="form-select"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              aria-label="Filter category"
            >
              <option value="">All Categories</option>
              {Object.entries(CATEGORY_META).map(([key, m]) => (
                <option key={key} value={key}>{m.short}</option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-3 col-lg-2">
            <select
              className="form-select"
              value={filterCompany}
              onChange={(e) => setFilterCompany(e.target.value)}
              aria-label="Filter company"
            >
              <option value="">All Companies</option>
              <option value="Recent Living Ltd">Recent Living Ltd</option>
              <option value="Recent Properties Ltd">Recent Properties Ltd</option>
            </select>
          </div>
          <div className="col-12 col-md-6 col-lg-3">
            <select
              className="form-select"
              value={filterBuildingId}
              onChange={(e) => setFilterBuildingId(e.target.value)}
              aria-label="Filter project site"
            >
              <option value="">All Project Sites</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-6 col-lg-2 d-flex align-items-center justify-content-lg-end gap-2">
            <div className="form-check form-switch mb-0">
              <input
                id="hideZeroSwitch"
                type="checkbox"
                className="form-check-input"
                checked={hideZero}
                onChange={(e) => setHideZero(e.target.checked)}
              />
              <label htmlFor="hideZeroSwitch" className="form-check-label small">Non-zero only</label>
            </div>
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-3 border-top">
          <div className="btn-group" role="tablist">
            <button
              type="button"
              className={`btn btn-sm ${subView === 'ledgers' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setSubView('ledgers')}
            >
              <i className="bi bi-journals me-1"></i> Ledger Accounts ({accounts.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${subView === 'vouchers' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setSubView('vouchers')}
            >
              <i className="bi bi-receipt me-1"></i> Voucher Journal ({transactions.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${subView === 'projects' ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setSubView('projects')}
            >
              <i className="bi bi-building me-1"></i> Site Costing
            </button>
          </div>
          {(filterCategory || filterCompany || filterBuildingId || searchTerm || hideZero) && (
            <button
              type="button"
              className="btn btn-sm btn-link text-decoration-none"
              onClick={() => {
                setFilterCategory('');
                setFilterCompany('');
                setFilterBuildingId('');
                setSearchTerm('');
                setHideZero(false);
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Detailed Selected Account Running Ledger */}
      {(selectedLedger || loadingLedger) && (
        <div className="glass-card p-3 p-md-4 border border-primary-subtle">
          {loadingLedger ? (
            <div className="text-center py-4 text-muted">Loading ledger statement...</div>
          ) : (
            <>
              <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-start gap-3 mb-3">
                <div>
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <span className="badge bg-primary">{selectedLedger.account.accountCode}</span>
                    <span className={`badge rounded-pill ${CATEGORY_META[selectedLedger.account.category]?.badge || 'bg-secondary-subtle'}`}>
                      {CATEGORY_META[selectedLedger.account.category]?.label || selectedLedger.account.category}
                    </span>
                    <span className="badge bg-secondary-subtle text-secondary-emphasis">{selectedLedger.account.company}</span>
                    {selectedLedger.account.buildingName && (
                      <span className="badge bg-info-subtle text-info-emphasis">
                        <i className="bi bi-geo-alt me-1"></i>{selectedLedger.account.buildingName}
                      </span>
                    )}
                  </div>
                  <h4 className="fw-bold mb-1">{selectedLedger.account.accountName}</h4>
                  <p className="small text-muted mb-0">
                    {selectedLedger.account.designationOrWork || 'General Ledger'} • FY {selectedLedger.account.fiscalPeriod}
                    {selectedLedger.account.notes ? ` • ${selectedLedger.account.notes}` : ''}
                  </p>
                </div>
                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary rounded-pill px-3"
                    onClick={() => openCreateVoucher(selectedLedger.account, 'debit')}
                  >
                    <i className="bi bi-plus-circle me-1"></i> Add Voucher
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                    onClick={() => setSelectedLedger(null)}
                  >
                    Close Statement
                  </button>
                </div>
              </div>

              <div className="row g-2 mb-3">
                <div className="col-4">
                  <div className="p-2 rounded border bg-body-tertiary">
                    <div className="small text-muted">Total Credit</div>
                    <div className="fw-bold">{formatBdt(selectedLedger.account.totalCredit)}</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 rounded border bg-body-tertiary">
                    <div className="small text-muted">Total Debit</div>
                    <div className="fw-bold">{formatBdt(selectedLedger.account.totalDebit)}</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="p-2 rounded border bg-body-tertiary">
                    <div className="small text-muted">Closing Balance</div>
                    <div className={`fw-bold ${selectedLedger.account.balance < 0 ? 'text-success' : selectedLedger.account.balance > 0 ? 'text-danger' : ''}`}>
                      {formatBdt(selectedLedger.account.balance)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 small">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Voucher</th>
                      <th>Particulars / Description</th>
                      <th>Project Site</th>
                      <th>Method</th>
                      <th className="text-end">Credit (৳)</th>
                      <th className="text-end">Debit (৳)</th>
                      <th className="text-end">Balance (৳)</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedLedger.transactions.length === 0 ? (
                      <tr><td colSpan={9} className="text-center text-muted py-3">No voucher entries yet.</td></tr>
                    ) : (
                      selectedLedger.transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="text-nowrap">{formatDate(tx.entryDate)}</td>
                          <td className="fw-semibold text-nowrap">{tx.voucherNo || '—'}</td>
                          <td>{tx.description}</td>
                          <td className="text-muted">{tx.buildingName || '—'}</td>
                          <td><span className="badge bg-secondary-subtle text-secondary-emphasis">{tx.paymentMethod}</span></td>
                          <td className="text-end fw-semibold">{tx.creditAmount > 0 ? formatBdt(tx.creditAmount) : '—'}</td>
                          <td className="text-end fw-semibold">{tx.debitAmount > 0 ? formatBdt(tx.debitAmount) : '—'}</td>
                          <td className={`text-end fw-bold ${tx.runningBalance < 0 ? 'text-success' : ''}`}>
                            {formatBdt(tx.runningBalance)}
                          </td>
                          <td className="text-end text-nowrap">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary me-1"
                              onClick={() => openEditVoucher(tx)}
                              title="Edit voucher"
                            >
                              <i className="bi bi-pencil"></i>
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDeleteVoucher(tx)}
                              title="Delete voucher"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Main Content Tab Views */}
      {loading ? (
        <div className="glass-card p-5 text-center text-muted">Loading accounting ledgers from Neon DB...</div>
      ) : subView === 'ledgers' ? (
        <div className="glass-card p-0 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Account / Party Name</th>
                  <th>Category</th>
                  <th>Project / Concern</th>
                  <th className="text-end">Credit (৳)</th>
                  <th className="text-end">Debit (৳)</th>
                  <th className="text-end">Net Balance (৳)</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {accounts.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-5 text-muted">
                      No matching ledger accounts found.
                    </td>
                  </tr>
                ) : (
                  accounts.map((acc) => {
                    const meta = CATEGORY_META[acc.category] || { short: acc.category, badge: 'bg-secondary-subtle' };
                    const tag = getCategoryBalanceTag(acc.category, acc.balance);
                    return (
                      <tr key={acc.id}>
                        <td className="fw-semibold text-nowrap">{acc.accountCode}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-link p-0 text-start fw-bold text-decoration-none"
                            onClick={() => openLedgerDetail(acc.id)}
                          >
                            {acc.accountName}
                          </button>
                          {acc.designationOrWork && (
                            <div className="small text-muted">{acc.designationOrWork}</div>
                          )}
                        </td>
                        <td>
                          <span className={`badge rounded-pill ${meta.badge}`}>{meta.short}</span>
                        </td>
                        <td>
                          <div className="small fw-semibold">{acc.buildingName || 'Corporate / General'}</div>
                          <div className="small text-muted">{acc.company}</div>
                        </td>
                        <td className="text-end text-nowrap">{formatBdt(acc.totalCredit)}</td>
                        <td className="text-end text-nowrap">{formatBdt(acc.totalDebit)}</td>
                        <td className={`text-end fw-bold text-nowrap ${acc.balance < 0 ? 'text-success' : ''}`}>
                          {formatBdt(acc.balance)}
                        </td>
                        <td>
                          <span className={`badge rounded-pill ${tag.cls}`}>{tag.text}</span>
                        </td>
                        <td className="text-end text-nowrap">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary me-1"
                            onClick={() => openLedgerDetail(acc.id)}
                            title="View ledger statement"
                          >
                            <i className="bi bi-journal-text"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-success me-1"
                            onClick={() => openCreateVoucher(acc, 'debit')}
                            title="Record voucher"
                          >
                            <i className="bi bi-plus-lg"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary me-1"
                            onClick={() => openEditAccount(acc)}
                            title="Edit account"
                          >
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteAccount(acc)}
                            title="Delete account"
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : subView === 'vouchers' ? (
        <div className="glass-card p-0 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Voucher No</th>
                  <th>Account / Party</th>
                  <th>Description</th>
                  <th>Site &amp; Method</th>
                  <th className="text-end">Credit (৳)</th>
                  <th className="text-end">Debit (৳)</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-5 text-muted">
                      No matching vouchers recorded.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="text-nowrap">{formatDate(tx.entryDate)}</td>
                      <td className="fw-semibold text-nowrap">{tx.voucherNo || '—'}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-link p-0 text-start fw-bold text-decoration-none"
                          onClick={() => openLedgerDetail(tx.accountId)}
                        >
                          {tx.accountName}
                        </button>
                        <div className="small text-muted">
                          {tx.accountCode} • {CATEGORY_META[tx.category]?.short || tx.category}
                        </div>
                      </td>
                      <td>{tx.description}</td>
                      <td>
                        <div className="small">{tx.buildingName || 'Corporate / General'}</div>
                        <span className="badge bg-secondary-subtle text-secondary-emphasis">{tx.paymentMethod}</span>
                      </td>
                      <td className="text-end text-nowrap fw-semibold">
                        {tx.creditAmount > 0 ? formatBdt(tx.creditAmount) : '—'}
                      </td>
                      <td className="text-end text-nowrap fw-semibold">
                        {tx.debitAmount > 0 ? formatBdt(tx.debitAmount) : '—'}
                      </td>
                      <td className="text-end text-nowrap">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary me-1"
                          onClick={() => openEditVoucher(tx)}
                          title="Edit voucher"
                        >
                          <i className="bi bi-pencil"></i>
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDeleteVoucher(tx)}
                          title="Delete voucher"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass-card p-0 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Project / Building Site</th>
                  <th className="text-end">Contractor Bills (Cr)</th>
                  <th className="text-end">Contractor Paid (Dr)</th>
                  <th className="text-end">Payable / Advance Net</th>
                  <th className="text-end">Site Salary Paid</th>
                  <th className="text-end">Vouchers</th>
                </tr>
              </thead>
              <tbody>
                {(summary?.projectBreakdown || []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5 text-muted">
                      No project-linked accounting transactions yet.
                    </td>
                  </tr>
                ) : (
                  summary.projectBreakdown.map((p) => (
                    <tr key={p.buildingId}>
                      <td className="fw-bold">
                        <button
                          type="button"
                          className="btn btn-link p-0 text-start fw-bold text-decoration-none"
                          onClick={() => {
                            setFilterBuildingId(String(p.buildingId));
                            setSubView('ledgers');
                          }}
                        >
                          {p.buildingName}
                        </button>
                      </td>
                      <td className="text-end">{formatBdt(p.payableBilled)}</td>
                      <td className="text-end">{formatBdt(p.payablePaid)}</td>
                      <td className={`text-end fw-bold ${p.payableNet < 0 ? 'text-success' : 'text-danger'}`}>
                        {formatBdt(p.payableNet)}
                      </td>
                      <td className="text-end">{formatBdt(p.salaryDisbursed)}</td>
                      <td className="text-end">{p.voucherCount}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Account Upsert Modal */}
      {showAccountModal && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(10, 14, 24, 0.72)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <form
              className="modal-content glass-card"
              style={{ backgroundColor: 'var(--bg-body)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' }}
              onSubmit={handleSaveAccount}
            >
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">
                  {accountForm.id ? 'Edit Ledger Account' : 'Create Ledger Account'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowAccountModal(false)} aria-label="Close"></button>
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-12 col-sm-4">
                    <label className="form-label fw-semibold">Account Code</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Auto if blank (e.g. 27)"
                      value={accountForm.accountCode}
                      onChange={(e) => setAccountForm({ ...accountForm, accountCode: e.target.value })}
                    />
                  </div>
                  <div className="col-12 col-sm-8">
                    <label className="form-label fw-semibold">Account / Party Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      placeholder="e.g. M/S Faruq Construction"
                      value={accountForm.accountName}
                      onChange={(e) => setAccountForm({ ...accountForm, accountName: e.target.value })}
                    />
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Ledger Category *</label>
                    <select
                      className="form-select"
                      value={accountForm.category}
                      onChange={(e) => setAccountForm({ ...accountForm, category: e.target.value })}
                    >
                      {Object.entries(CATEGORY_META).map(([key, m]) => (
                        <option key={key} value={key}>{m.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Company / Concern *</label>
                    <select
                      className="form-select"
                      value={accountForm.company}
                      onChange={(e) => setAccountForm({ ...accountForm, company: e.target.value })}
                    >
                      <option value="Recent Living Ltd">Recent Living Ltd</option>
                      <option value="Recent Properties Ltd">Recent Properties Ltd</option>
                    </select>
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Linked Project Site</label>
                    <select
                      className="form-select"
                      value={accountForm.buildingId}
                      onChange={(e) => setAccountForm({ ...accountForm, buildingId: e.target.value })}
                    >
                      <option value="">Corporate / Unassigned</option>
                      {buildings.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Work Scope / Designation</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Civil Contractor, Engineer, Investor"
                      value={accountForm.designationOrWork}
                      onChange={(e) => setAccountForm({ ...accountForm, designationOrWork: e.target.value })}
                    />
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Phone</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="+880..."
                      value={accountForm.phone}
                      onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Fiscal Period</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. 2025-2026"
                      value={accountForm.fiscalPeriod}
                      onChange={(e) => setAccountForm({ ...accountForm, fiscalPeriod: e.target.value })}
                    />
                  </div>
                  {!accountForm.id && (
                    <>
                      <div className="col-12 col-sm-6">
                        <label className="form-label fw-semibold">Opening Credit (৳)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="form-control"
                          placeholder="0.00"
                          value={accountForm.openingCredit}
                          onChange={(e) => setAccountForm({ ...accountForm, openingCredit: e.target.value })}
                        />
                      </div>
                      <div className="col-12 col-sm-6">
                        <label className="form-label fw-semibold">Opening Debit / Advance (৳)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="form-control"
                          placeholder="0.00"
                          value={accountForm.openingDebit}
                          onChange={(e) => setAccountForm({ ...accountForm, openingDebit: e.target.value })}
                        />
                      </div>
                    </>
                  )}
                  <div className="col-12">
                    <label className="form-label fw-semibold">Notes</label>
                    <textarea
                      className="form-control"
                      rows={2}
                      value={accountForm.notes}
                      onChange={(e) => setAccountForm({ ...accountForm, notes: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer border-top">
                <button type="button" className="btn btn-outline-secondary rounded-pill" onClick={() => setShowAccountModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary rounded-pill px-4" disabled={savingAccount}>
                  {savingAccount ? 'Saving...' : (accountForm.id ? 'Save Changes' : 'Create Account')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Voucher Upsert Modal */}
      {showVoucherModal && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(10, 14, 24, 0.72)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <form
              className="modal-content glass-card"
              style={{ backgroundColor: 'var(--bg-body)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' }}
              onSubmit={handleSaveVoucher}
            >
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">
                  {voucherForm.id ? 'Edit Voucher Entry' : 'Record Accounting Voucher'}
                </h5>
                <button type="button" className="btn-close" onClick={() => setShowVoucherModal(false)} aria-label="Close"></button>
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-12 col-sm-7">
                    <label className="form-label fw-semibold">Ledger Account *</label>
                    <select
                      className="form-select"
                      required
                      value={voucherForm.accountId}
                      onChange={(e) => setVoucherForm({ ...voucherForm, accountId: e.target.value })}
                    >
                      <option value="">Choose account...</option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          [{a.accountCode}] {a.accountName} ({CATEGORY_META[a.category]?.short || a.category})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12 col-sm-5">
                    <label className="form-label fw-semibold">Project Site</label>
                    <select
                      className="form-select"
                      value={voucherForm.buildingId}
                      onChange={(e) => setVoucherForm({ ...voucherForm, buildingId: e.target.value })}
                    >
                      <option value="">Corporate / Account Default</option>
                      {buildings.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6 col-sm-4">
                    <label className="form-label fw-semibold">Entry Date *</label>
                    <input
                      type="date"
                      className="form-control"
                      required
                      value={voucherForm.entryDate}
                      onChange={(e) => setVoucherForm({ ...voucherForm, entryDate: e.target.value })}
                    />
                  </div>
                  <div className="col-6 col-sm-4">
                    <label className="form-label fw-semibold">Voucher No</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Auto (e.g. PV-104)"
                      value={voucherForm.voucherNo}
                      onChange={(e) => setVoucherForm({ ...voucherForm, voucherNo: e.target.value })}
                    />
                  </div>
                  <div className="col-12 col-sm-4">
                    <label className="form-label fw-semibold">Payment Method</label>
                    <select
                      className="form-select"
                      value={voucherForm.paymentMethod}
                      onChange={(e) => setVoucherForm({ ...voucherForm, paymentMethod: e.target.value })}
                    >
                      <option value="Cash">Cash</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Journal / Bill">Journal / Bill</option>
                      <option value="Adjustment">Adjustment</option>
                    </select>
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Entry Type *</label>
                    <select
                      className="form-select"
                      value={voucherForm.side}
                      onChange={(e) => setVoucherForm({ ...voucherForm, side: e.target.value })}
                    >
                      <option value="debit">Debit — Payment / Payout / Withdrawal</option>
                      <option value="credit">Credit — Bill / Deposit / Salary Accrual</option>
                    </select>
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Amount (BDT ৳) *</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      className="form-control"
                      placeholder="0.00"
                      value={voucherForm.amount}
                      onChange={(e) => setVoucherForm({ ...voucherForm, amount: e.target.value })}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-semibold">Particulars / Description *</label>
                    <input
                      type="text"
                      required
                      className="form-control"
                      placeholder="e.g. Brick supply bill #14 or Payment against sand delivery"
                      value={voucherForm.description}
                      onChange={(e) => setVoucherForm({ ...voucherForm, description: e.target.value })}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-semibold">Internal Remarks</label>
                    <input
                      type="text"
                      className="form-control"
                      value={voucherForm.notes}
                      onChange={(e) => setVoucherForm({ ...voucherForm, notes: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer border-top">
                <button type="button" className="btn btn-outline-secondary rounded-pill" onClick={() => setShowVoucherModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary rounded-pill px-4" disabled={savingVoucher}>
                  {savingVoucher ? 'Saving...' : (voucherForm.id ? 'Update Voucher' : 'Post Voucher')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
