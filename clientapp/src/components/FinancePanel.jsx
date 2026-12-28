import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { api } from '../api/client';
import PdfExportBar from './PdfExportBar';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Cheque', 'Journal / Bill', 'Adjustment'];

const ENTRY_KINDS = [
  'Bill', 'Cash', 'Advance', 'Investment', 'Withdrawal',
  'Salary', 'Profit', 'Bonus', 'Opening', 'Receivable', 'Collection',
];

const WORKBOOK_TABS = [
  { id: 'master', label: 'Master Balance Sheet', subtitle: 'All 6 Books & Monthly Due', icon: 'bi-grid-1x2-fill', category: '' },
  { id: 'Payable', label: 'Payables (Contractors)', subtitle: 'Bills, Memos & Cash Paid', icon: 'bi-truck', category: 'Payable' },
  { id: 'Investment', label: 'Investments (Principal)', subtitle: 'Deposits & Withdrawals', icon: 'bi-piggy-bank', category: 'Investment' },
  { id: 'InvestmentProfit', label: 'Investment Profit', subtitle: 'Monthly Profit & Payouts', icon: 'bi-graph-up-arrow', category: 'InvestmentProfit' },
  { id: 'Director', label: 'Director Capital & Bonus', subtitle: 'Share Capital & Bonus Books', icon: 'bi-award', category: 'DirectorCapital' },
  { id: 'Salary', label: 'Salary & Allowances', subtitle: 'Monthly Payroll & Advances', icon: 'bi-people-fill', category: 'Salary' },
  { id: 'Receivable', label: 'Client Receivables', subtitle: 'Flat Sales & Collections', icon: 'bi-house-check', category: 'Receivable' },
  { id: 'vouchers', label: 'All Vouchers', subtitle: 'Cross-Book Journal', icon: 'bi-journal-text', category: '' },
];

const CATEGORY_META = {
  Payable: {
    label: 'Payables (Contractors & Suppliers)',
    creditLabel: 'Payable / Bill (Cr)',
    debitLabel: 'Paid / Cash (Dr)',
    balancePositiveLabel: 'Payable Due',
    balanceNegativeLabel: 'Advance Paid',
    workLabel: 'Work / Trade',
    defaultKindCr: 'Bill',
    defaultKindDr: 'Cash',
    badge: 'text-warning bg-warning bg-opacity-10 border-warning border-opacity-25',
  },
  Investment: {
    label: 'Investments (Principal)',
    creditLabel: 'Invested (Cr)',
    debitLabel: 'Withdrawn (Dr)',
    balancePositiveLabel: 'Net Invested',
    balanceNegativeLabel: 'Overdrawn',
    workLabel: 'Portfolio Role',
    defaultKindCr: 'Investment',
    defaultKindDr: 'Withdrawal',
    badge: 'text-primary bg-primary bg-opacity-10 border-primary border-opacity-25',
  },
  InvestmentProfit: {
    label: 'Investment Profit Share',
    creditLabel: 'Profit Accrued (Cr)',
    debitLabel: 'Profit Paid (Dr)',
    balancePositiveLabel: 'Profit Payable',
    balanceNegativeLabel: 'Advance Profit',
    workLabel: 'Profit Basis',
    defaultKindCr: 'Profit',
    defaultKindDr: 'Cash',
    badge: 'text-success bg-success bg-opacity-10 border-success border-opacity-25',
  },
  DirectorCapital: {
    label: 'Director Share Capital',
    creditLabel: 'Paid-in Capital (Cr)',
    debitLabel: 'Capital Returned (Dr)',
    balancePositiveLabel: 'Capital Held',
    balanceNegativeLabel: 'Receivable',
    workLabel: 'Director Role',
    defaultKindCr: 'Capital',
    defaultKindDr: 'Withdrawal',
    badge: 'text-info bg-info bg-opacity-10 border-info border-opacity-25',
  },
  DirectorBonus: {
    label: 'Director Capital Bonus',
    creditLabel: 'Bonus Declared (Cr)',
    debitLabel: 'Bonus Paid (Dr)',
    balancePositiveLabel: 'Bonus Payable',
    balanceNegativeLabel: 'Advance Bonus',
    workLabel: 'Director Role',
    defaultKindCr: 'Bonus',
    defaultKindDr: 'Cash',
    badge: 'text-info bg-info bg-opacity-10 border-info border-opacity-25',
  },
  Salary: {
    label: 'Staff Salary & Allowances',
    creditLabel: 'Salary Accrued (Cr)',
    debitLabel: 'Cash / Advance (Dr)',
    balancePositiveLabel: 'Salary Due',
    balanceNegativeLabel: 'Advance Taken',
    workLabel: 'Designation',
    defaultKindCr: 'Salary',
    defaultKindDr: 'Cash',
    badge: 'text-secondary bg-secondary bg-opacity-10 border-secondary border-opacity-25',
  },
  Receivable: {
    label: 'Client Flat Receivables',
    creditLabel: 'Installment Billed (Cr)',
    debitLabel: 'Collected (Dr)',
    balancePositiveLabel: 'Receivable Due',
    balanceNegativeLabel: 'Advance Credit',
    workLabel: 'Unit / Contract',
    defaultKindCr: 'Receivable',
    defaultKindDr: 'Collection',
    badge: 'text-danger bg-danger bg-opacity-10 border-danger border-opacity-25',
  },
};

function formatBdt(amount) {
  const num = Number(amount || 0);
  const abs = Math.abs(num);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(abs);
  return num < 0 ? `-৳${formatted}` : `৳${formatted}`;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function formatBalanceBadge(category, balance) {
  const val = Number(balance || 0);
  if (val === 0) return { text: 'Settled (0)', cls: 'bg-secondary bg-opacity-10 text-secondary' };
  const meta = CATEGORY_META[category];
  if (val > 0) {
    const isEquity = category === 'Investment' || category === 'DirectorCapital';
    return {
      text: meta?.balancePositiveLabel || 'Credit Balance',
      cls: isEquity ? 'bg-primary bg-opacity-10 text-primary' : 'bg-danger bg-opacity-10 text-danger',
    };
  }
  return {
    text: meta?.balanceNegativeLabel || 'Advance',
    cls: 'bg-success bg-opacity-10 text-success',
  };
}

/**
 * Full Excel-faithful Finance & Accounting Management console.
 * Supports all 6 company workbooks (Payable, Investment, Investment Profit, Director Share Capital,
 * Director Capital Bonus, Salary & Allowances) plus Client Receivables, inline party editing,
 * inline spreadsheet row entry/editing, Qty x Rate auto-calculation, Monthly Due Summary, PDF & CSV exports.
 */
export default function FinancePanel({ buildings = [], showToast }) {
  const [activeTab, setActiveTab] = useState('master');
  const [directorSubBook, setDirectorSubBook] = useState('DirectorCapital');
  const [filterCompany, setFilterCompany] = useState('');
  const [filterBuildingId, setFilterBuildingId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [hideZero, setHideZero] = useState(false);

  const [summary, setSummary] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [monthlyDue, setMonthlyDue] = useState(null);
  const [vouchers, setVouchers] = useState([]);
  const [voucherKindFilter, setVoucherKindFilter] = useState('');
  const [voucherMonthFilter, setVoucherMonthFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Open Excel Subsidiary Sheet state
  const [selectedLedger, setSelectedLedger] = useState(null);
  const [sheetHeaderForm, setSheetHeaderForm] = useState(null);
  const [savingHeader, setSavingHeader] = useState(false);
  const [ledgerLoading, setLedgerLoading] = useState(false);

  // Inline Spreadsheet Add Row state inside Open Sheet
  const [newRow, setNewRow] = useState(createEmptyRow('Payable'));
  const [savingNewRow, setSavingNewRow] = useState(false);

  // Inline Spreadsheet Edit Row state inside Open Sheet
  const [editingTxId, setEditingTxId] = useState(null);
  const [editTxForm, setEditTxForm] = useState(null);
  const [savingEditRow, setSavingEditRow] = useState(false);

  // Account Create / Edit Modal
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountForm, setAccountForm] = useState(createDefaultAccountForm('Payable'));

  // Quick Voucher Modal (triggered from +Cr / -Dr buttons in register table)
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [savingVoucher, setSavingVoucher] = useState(false);
  const [voucherForm, setVoucherForm] = useState(createDefaultVoucherForm(''));

  const tabRefs = useRef({});

  const activeCategory = useMemo(() => {
    if (activeTab === 'Director') return directorSubBook;
    if (activeTab === 'master' || activeTab === 'vouchers') return '';
    return activeTab;
  }, [activeTab, directorSubBook]);

  const activeMeta = CATEGORY_META[activeCategory] || CATEGORY_META.Payable;

  function createDefaultAccountForm(category) {
    return {
      id: null,
      accountCode: '',
      accountName: '',
      category: category || 'Payable',
      company: category === 'DirectorCapital' || category === 'DirectorBonus' ? 'Recent Properties Ltd' : 'Recent Living Ltd',
      buildingId: '',
      designationOrWork: '',
      phone: '',
      fiscalPeriod: category === 'Salary' ? '2026-2027' : category?.startsWith('Director') ? '2019-2020' : '2024-2025',
      notes: '',
      isActive: true,
      openingCredit: '',
      openingDebit: '',
    };
  }

  function createDefaultVoucherForm(accountId, category = 'Payable', mode = 'debit') {
    const meta = CATEGORY_META[category] || CATEGORY_META.Payable;
    return {
      id: null,
      accountId: accountId ? String(accountId) : '',
      buildingId: '',
      entryDate: todayIso(),
      voucherNo: '',
      description: '',
      paymentMethod: mode === 'debit' ? 'Cash' : 'Journal / Bill',
      entryKind: mode === 'debit' ? meta.defaultKindDr : meta.defaultKindCr,
      periodMonth: '',
      unitQty: '',
      unitRate: '',
      creditAmount: '',
      debitAmount: '',
      notes: '',
    };
  }

  function createEmptyRow(category = 'Payable') {
    const meta = CATEGORY_META[category] || CATEGORY_META.Payable;
    return {
      entryDate: todayIso(),
      voucherNo: '',
      description: '',
      paymentMethod: 'Cash',
      entryKind: meta.defaultKindCr,
      periodMonth: '',
      unitQty: '',
      unitRate: '',
      creditAmount: '',
      debitAmount: '',
      buildingId: '',
      notes: '',
    };
  }

  const loadFinanceData = useCallback(async () => {
    setLoading(true);
    try {
      const [sumData, accData, dueData, txData] = await Promise.all([
        api.getFinanceSummary({ company: filterCompany, buildingId: filterBuildingId }),
        api.getFinanceAccounts({
          category: activeCategory,
          company: filterCompany,
          buildingId: filterBuildingId,
          search: searchTerm,
          onlyNonZero: hideZero,
        }),
        api.getFinanceMonthlyDue({ company: filterCompany, buildingId: filterBuildingId }),
        api.getFinanceTransactions({
          category: activeCategory,
          company: filterCompany,
          buildingId: filterBuildingId,
          entryKind: voucherKindFilter,
          periodMonth: voucherMonthFilter,
          search: searchTerm,
          limit: 500,
        }),
      ]);
      setSummary(sumData);
      setAccounts(accData || []);
      setMonthlyDue(dueData);
      setVouchers(txData || []);
    } catch (err) {
      showToast?.(err.message || 'Failed to load finance & accounting ledgers.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [activeCategory, filterCompany, filterBuildingId, searchTerm, hideZero, voucherKindFilter, voucherMonthFilter, showToast]);

  useEffect(() => {
    loadFinanceData();
  }, [loadFinanceData]);

  const openLedgerSheet = async (accountId) => {
    setLedgerLoading(true);
    setEditingTxId(null);
    setEditTxForm(null);
    try {
      const data = await api.getFinanceAccountLedger(accountId);
      setSelectedLedger(data);
      const a = data.account;
      setSheetHeaderForm({
        id: a.id,
        accountCode: a.accountCode || '',
        accountName: a.accountName || '',
        category: a.category,
        company: a.company || 'Recent Living Ltd',
        buildingId: a.buildingId ? String(a.buildingId) : '',
        designationOrWork: a.designationOrWork || '',
        phone: a.phone || '',
        fiscalPeriod: a.fiscalPeriod || '2024-2025',
        notes: a.notes || '',
        isActive: a.isActive !== false,
      });
      setNewRow({
        ...createEmptyRow(a.category),
        buildingId: a.buildingId ? String(a.buildingId) : '',
      });
    } catch (err) {
      showToast?.(err.message || 'Failed to open subsidiary sheet.', 'danger');
    } finally {
      setLedgerLoading(false);
    }
  };

  const handleSaveSheetHeader = async (e) => {
    e.preventDefault();
    if (!sheetHeaderForm) return;
    setSavingHeader(true);
    try {
      await api.updateFinanceAccount(sheetHeaderForm.id, {
        ...sheetHeaderForm,
        buildingId: sheetHeaderForm.buildingId ? Number(sheetHeaderForm.buildingId) : null,
      });
      showToast?.('Account header fields saved.');
      await Promise.all([loadFinanceData(), openLedgerSheet(sheetHeaderForm.id)]);
    } catch (err) {
      showToast?.(err.message || 'Failed to update account header.', 'danger');
    } finally {
      setSavingHeader(false);
    }
  };

  const handleAddInlineRow = async (e) => {
    e.preventDefault();
    if (!selectedLedger?.account) return;
    const acc = selectedLedger.account;
    const qty = newRow.unitQty ? Number(newRow.unitQty) : null;
    const rate = newRow.unitRate ? Number(newRow.unitRate) : null;
    let cr = Number(newRow.creditAmount || 0);
    const dr = Number(newRow.debitAmount || 0);
    if (qty > 0 && rate > 0 && cr === 0 && dr === 0) {
      cr = Math.round(qty * rate * 100) / 100;
    }

    setSavingNewRow(true);
    try {
      await api.createFinanceTransaction({
        accountId: acc.id,
        buildingId: newRow.buildingId ? Number(newRow.buildingId) : (acc.buildingId || null),
        entryDate: newRow.entryDate || null,
        voucherNo: newRow.voucherNo || null,
        description: newRow.description || `${newRow.entryKind || 'Ledger'} entry${newRow.periodMonth ? ` - ${newRow.periodMonth}` : ''}`,
        paymentMethod: newRow.paymentMethod,
        entryKind: newRow.entryKind || null,
        periodMonth: newRow.periodMonth || null,
        unitQty: qty,
        unitRate: rate,
        creditAmount: cr,
        debitAmount: dr,
        notes: newRow.notes || null,
      });
      showToast?.('Spreadsheet row added.');
      await Promise.all([loadFinanceData(), openLedgerSheet(acc.id)]);
    } catch (err) {
      showToast?.(err.message || 'Failed to add row.', 'danger');
    } finally {
      setSavingNewRow(false);
    }
  };

  const startInlineEdit = (tx) => {
    setEditingTxId(tx.id);
    setEditTxForm({
      id: tx.id,
      accountId: tx.accountId,
      buildingId: tx.buildingId ? String(tx.buildingId) : '',
      entryDate: tx.entryDate ? String(tx.entryDate).slice(0, 10) : todayIso(),
      voucherNo: tx.voucherNo || '',
      description: tx.description || '',
      paymentMethod: tx.paymentMethod || 'Cash',
      entryKind: tx.entryKind || '',
      periodMonth: tx.periodMonth || '',
      unitQty: tx.unitQty != null ? String(tx.unitQty) : '',
      unitRate: tx.unitRate != null ? String(tx.unitRate) : '',
      creditAmount: String(tx.creditAmount ?? 0),
      debitAmount: String(tx.debitAmount ?? 0),
      notes: tx.notes || '',
    });
  };

  const handleSaveInlineEdit = async (e) => {
    e?.preventDefault();
    if (!editTxForm) return;
    setSavingEditRow(true);
    try {
      await api.updateFinanceTransaction(editTxForm.id, {
        accountId: Number(editTxForm.accountId),
        buildingId: editTxForm.buildingId ? Number(editTxForm.buildingId) : null,
        entryDate: editTxForm.entryDate || null,
        voucherNo: editTxForm.voucherNo || null,
        description: editTxForm.description,
        paymentMethod: editTxForm.paymentMethod,
        entryKind: editTxForm.entryKind || null,
        periodMonth: editTxForm.periodMonth || null,
        unitQty: editTxForm.unitQty ? Number(editTxForm.unitQty) : null,
        unitRate: editTxForm.unitRate ? Number(editTxForm.unitRate) : null,
        creditAmount: Number(editTxForm.creditAmount || 0),
        debitAmount: Number(editTxForm.debitAmount || 0),
        notes: editTxForm.notes || null,
      });
      showToast?.('Row updated.');
      setEditingTxId(null);
      setEditTxForm(null);
      await loadFinanceData();
      if (selectedLedger?.account?.id === Number(editTxForm.accountId)) {
        await openLedgerSheet(selectedLedger.account.id);
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to update row.', 'danger');
    } finally {
      setSavingEditRow(false);
    }
  };

  const handleDeleteVoucher = async (tx) => {
    if (!window.confirm(`Delete row "${tx.description}" (${tx.voucherNo || 'No voucher'})?`)) return;
    try {
      await api.deleteFinanceTransaction(tx.id);
      showToast?.('Row deleted.');
      await loadFinanceData();
      if (selectedLedger?.account?.id === tx.accountId) {
        await openLedgerSheet(tx.accountId);
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to delete row.', 'danger');
    }
  };

  const openCreateAccountModal = (categoryOverride) => {
    const cat = categoryOverride || activeCategory || 'Payable';
    setAccountForm(createDefaultAccountForm(cat));
    setShowAccountModal(true);
  };

  const openEditAccountModal = (acc) => {
    setAccountForm({
      id: acc.id,
      accountCode: acc.accountCode || '',
      accountName: acc.accountName || '',
      category: acc.category || 'Payable',
      company: acc.company || 'Recent Living Ltd',
      buildingId: acc.buildingId ? String(acc.buildingId) : '',
      designationOrWork: acc.designationOrWork || '',
      phone: acc.phone || '',
      fiscalPeriod: acc.fiscalPeriod || '2024-2025',
      notes: acc.notes || '',
      isActive: acc.isActive !== false,
      openingCredit: '',
      openingDebit: '',
    });
    setShowAccountModal(true);
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    setSavingAccount(true);
    try {
      const payload = {
        accountCode: accountForm.accountCode || null,
        accountName: accountForm.accountName,
        category: accountForm.category,
        company: accountForm.company,
        buildingId: accountForm.buildingId ? Number(accountForm.buildingId) : null,
        designationOrWork: accountForm.designationOrWork || null,
        phone: accountForm.phone || null,
        fiscalPeriod: accountForm.fiscalPeriod || '2024-2025',
        notes: accountForm.notes || null,
        isActive: accountForm.isActive,
        openingCredit: accountForm.openingCredit ? Number(accountForm.openingCredit) : null,
        openingDebit: accountForm.openingDebit ? Number(accountForm.openingDebit) : null,
      };
      if (accountForm.id) {
        await api.updateFinanceAccount(accountForm.id, payload);
        showToast?.('Account updated.');
      } else {
        await api.createFinanceAccount(payload);
        showToast?.('New party / ledger account created.');
      }
      setShowAccountModal(false);
      await loadFinanceData();
    } catch (err) {
      showToast?.(err.message || 'Failed to save ledger account.', 'danger');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleDeleteAccount = async (acc) => {
    if (!window.confirm(`Delete "${acc.accountName}" (${acc.accountCode}) and all its ${acc.transactionCount} rows?`)) {
      return;
    }
    try {
      await api.deleteFinanceAccount(acc.id);
      showToast?.('Account deleted.');
      if (selectedLedger?.account?.id === acc.id) {
        setSelectedLedger(null);
      }
      await loadFinanceData();
    } catch (err) {
      showToast?.(err.message || 'Failed to delete account.', 'danger');
    }
  };

  const openQuickVoucher = (acc, mode) => {
    const f = createDefaultVoucherForm(acc?.id, acc?.category || 'Payable', mode);
    f.buildingId = acc?.buildingId ? String(acc.buildingId) : '';
    if (acc?.category === 'Payable' && mode === 'debit') {
      f.description = 'Cash Account Payment';
      f.paymentMethod = 'Cash';
    } else if (acc?.category === 'Investment') {
      f.description = mode === 'credit' ? 'Investor Principal Deposit' : 'Principal Withdrawal';
    } else if (acc?.category === 'Salary') {
      f.description = mode === 'credit' ? `Monthly Salary Accrued - ${MONTHS[new Date().getMonth()]}` : 'Salary / Advance Cash Paid';
      f.periodMonth = mode === 'credit' ? MONTHS[new Date().getMonth()] : '';
    } else if (acc?.category === 'InvestmentProfit') {
      f.description = mode === 'credit' ? `Monthly Profit - ${MONTHS[new Date().getMonth()]}` : 'Cash Profit Payout';
      f.periodMonth = mode === 'credit' ? MONTHS[new Date().getMonth()] : '';
    } else if (acc?.category === 'DirectorBonus') {
      f.description = mode === 'credit' ? 'Director Capital Bonus Declared' : 'Director Bonus Paid';
    }
    setVoucherForm(f);
    setShowVoucherModal(true);
  };

  const handleSaveVoucherModal = async (e) => {
    e.preventDefault();
    setSavingVoucher(true);
    try {
      await api.createFinanceTransaction({
        accountId: Number(voucherForm.accountId),
        buildingId: voucherForm.buildingId ? Number(voucherForm.buildingId) : null,
        entryDate: voucherForm.entryDate || null,
        voucherNo: voucherForm.voucherNo || null,
        description: voucherForm.description,
        paymentMethod: voucherForm.paymentMethod,
        entryKind: voucherForm.entryKind || null,
        periodMonth: voucherForm.periodMonth || null,
        unitQty: voucherForm.unitQty ? Number(voucherForm.unitQty) : null,
        unitRate: voucherForm.unitRate ? Number(voucherForm.unitRate) : null,
        creditAmount: Number(voucherForm.creditAmount || 0),
        debitAmount: Number(voucherForm.debitAmount || 0),
        notes: voucherForm.notes || null,
      });
      showToast?.('Voucher entry saved.');
      setShowVoucherModal(false);
      await loadFinanceData();
      if (selectedLedger?.account?.id === Number(voucherForm.accountId)) {
        await openLedgerSheet(selectedLedger.account.id);
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to save voucher.', 'danger');
    } finally {
      setSavingVoucher(false);
    }
  };

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setSelectedLedger(null);
    setEditingTxId(null);
    tabRefs.current[tabId]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const categoryTotals = useMemo(() => {
    const map = {};
    (summary?.categories || []).forEach((c) => { map[c.category] = c; });
    return map;
  }, [summary]);

  const registerTotals = useMemo(() => ({
    credit: accounts.reduce((s, a) => s + Number(a.totalCredit || 0), 0),
    debit: accounts.reduce((s, a) => s + Number(a.totalDebit || 0), 0),
    balance: accounts.reduce((s, a) => s + Number(a.balance || 0), 0),
  }), [accounts]);

  const downloadSheetCsv = async (accountId) => {
    try {
      const url = api.getFinanceReportCsvUrl({ accountId });
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `ledger-sheet-${accountId}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
      showToast?.('Downloaded Excel CSV sheet.');
    } catch (err) {
      showToast?.(err.message || 'CSV export failed.', 'danger');
    }
  };

  return (
    <div className="fade-in-up">
      {/* 1. Workbook Navigation Tab Strip (All 6 Excel Workbooks + Receivables + All Vouchers) */}
      <div className="glass-card p-3 mb-3">
        <div
          className="finance-tablist"
          role="tablist"
          aria-label="Finance & Accounting Workbooks"
        >
          {WORKBOOK_TABS.map((tab) => {
            const selected = activeTab === tab.id;
            const catCount = tab.id === 'Director'
              ? (categoryTotals.DirectorCapital?.accountCount || 0) + (categoryTotals.DirectorBonus?.accountCount || 0)
              : tab.category
                ? (categoryTotals[tab.category]?.accountCount || 0)
                : null;
            return (
              <button
                key={tab.id}
                ref={(el) => { tabRefs.current[tab.id] = el; }}
                type="button"
                role="tab"
                aria-selected={selected}
                className="finance-tab-btn d-inline-flex align-items-center gap-2"
                onClick={() => switchTab(tab.id)}
              >
                <i className={`bi ${tab.icon}`} />
                <span>{tab.label}</span>
                {catCount !== null && (
                  <span className="badge rounded-pill bg-secondary bg-opacity-25 text-body" style={{ fontSize: '0.7rem' }}>
                    {catCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Company, Site, Search & Quick Create Bar */}
        <div className="row g-2 align-items-center mt-2">
          <div className="col-12 col-md-3">
            <select
              className="form-select form-select-sm"
              value={filterCompany}
              onChange={(e) => setFilterCompany(e.target.value)}
              aria-label="Filter by Company"
            >
              <option value="">All Group Companies</option>
              <option value="Recent Living Ltd">Recent Living Ltd</option>
              <option value="Recent Properties Ltd">Recent Properties Ltd</option>
            </select>
          </div>
          <div className="col-12 col-md-3">
            <select
              className="form-select form-select-sm"
              value={filterBuildingId}
              onChange={(e) => setFilterBuildingId(e.target.value)}
              aria-label="Filter by Project Site"
            >
              <option value="">All Project Sites</option>
              {buildings.map((b) => (
                <option key={b.id} value={String(b.id)}>{b.name}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-4">
            <div className="input-group input-group-sm">
              <span className="input-group-text"><i className="bi bi-search" /></span>
              <input
                type="search"
                className="form-control"
                placeholder="Search party name, code, memo # or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-2 d-grid">
            <button
              type="button"
              className="btn btn-primary btn-sm rounded-pill fw-semibold"
              onClick={() => openCreateAccountModal()}
            >
              <i className="bi bi-plus-lg me-1" />New Party
            </button>
          </div>
        </div>
      </div>

      {/* 2. Monthly / Yearly / All PDF & Excel CSV Report Export Bar */}
      <div className="mb-3">
        <PdfExportBar
          label={activeCategory ? activeMeta.label : 'Group Finance & Accounting'}
          buildUrl={({ period, year, month }) =>
            api.getFinanceReportPdfUrl({
              period,
              year,
              month,
              company: filterCompany,
              category: activeCategory,
              buildingId: filterBuildingId,
            })
          }
          buildCsvUrl={({ period, year, month }) =>
            api.getFinanceReportCsvUrl({
              period,
              year,
              month,
              company: filterCompany,
              category: activeCategory,
              buildingId: filterBuildingId,
            })
          }
          notify={showToast}
        />
      </div>

      {/* 3. Open Individual Excel Party Sheet (When user clicks "Open Sheet" on any party) */}
      {selectedLedger?.account && sheetHeaderForm && (
        <div className="glass-card p-3 p-md-4 mb-4 border-primary border-opacity-50">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-3 border-bottom">
            <div>
              <span className="badge bg-primary bg-opacity-10 text-primary mb-1">
                EXCEL SHEET {sheetHeaderForm.accountCode} • {CATEGORY_META[sheetHeaderForm.category]?.label || sheetHeaderForm.category}
              </span>
              <h5 className="fw-bold mb-0">{sheetHeaderForm.accountName}</h5>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-success rounded-pill px-3"
                onClick={() => downloadSheetCsv(selectedLedger.account.id)}
              >
                <i className="bi bi-file-earmark-spreadsheet me-1" />Export Sheet CSV
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                onClick={() => { setSelectedLedger(null); setEditingTxId(null); }}
              >
                <i className="bi bi-arrow-left me-1" />Back to Summary Register
              </button>
            </div>
          </div>

          {/* Inline Editable Sheet Header Fields */}
          <form onSubmit={handleSaveSheetHeader} className="row g-2 mb-3 p-3 rounded border" style={{ backgroundColor: 'rgba(148,163,184,0.06)' }}>
            <div className="col-6 col-md-2">
              <label className="form-label small fw-semibold mb-1">Sl / Code</label>
              <input
                type="text"
                className="form-control form-control-sm"
                value={sheetHeaderForm.accountCode}
                onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, accountCode: e.target.value })}
                required
              />
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label small fw-semibold mb-1">Party / Person Name</label>
              <input
                type="text"
                className="form-control form-control-sm"
                value={sheetHeaderForm.accountName}
                onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, accountName: e.target.value })}
                required
              />
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label small fw-semibold mb-1">{CATEGORY_META[sheetHeaderForm.category]?.workLabel || 'Work / Designation'}</label>
              <input
                type="text"
                className="form-control form-control-sm"
                value={sheetHeaderForm.designationOrWork}
                onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, designationOrWork: e.target.value })}
              />
            </div>
            <div className="col-6 col-md-2">
              <label className="form-label small fw-semibold mb-1">Company</label>
              <select
                className="form-select form-select-sm"
                value={sheetHeaderForm.company}
                onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, company: e.target.value })}
              >
                <option value="Recent Living Ltd">Recent Living Ltd</option>
                <option value="Recent Properties Ltd">Recent Properties Ltd</option>
              </select>
            </div>
            <div className="col-6 col-md-2">
              <label className="form-label small fw-semibold mb-1">Linked Site</label>
              <select
                className="form-select form-select-sm"
                value={sheetHeaderForm.buildingId}
                onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, buildingId: e.target.value })}
              >
                <option value="">General</option>
                {buildings.map((b) => (
                  <option key={b.id} value={String(b.id)}>{b.name}</option>
                ))}
              </select>
            </div>
            <div className="col-4 col-md-2">
              <label className="form-label small fw-semibold mb-1">Fiscal Year</label>
              <input
                type="text"
                className="form-control form-control-sm"
                value={sheetHeaderForm.fiscalPeriod}
                onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, fiscalPeriod: e.target.value })}
              />
            </div>
            <div className="col-8 col-md-3">
              <label className="form-label small fw-semibold mb-1">Phone</label>
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="01..."
                value={sheetHeaderForm.phone}
                onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, phone: e.target.value })}
              />
            </div>
            <div className="col-12 col-md-5">
              <label className="form-label small fw-semibold mb-1">Ledger Notes</label>
              <input
                type="text"
                className="form-control form-control-sm"
                value={sheetHeaderForm.notes}
                onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, notes: e.target.value })}
              />
            </div>
            <div className="col-12 col-md-2 d-flex align-items-end">
              <button type="submit" className="btn btn-sm btn-primary w-100 rounded-pill fw-semibold" disabled={savingHeader}>
                {savingHeader ? 'Saving...' : 'Save Header'}
              </button>
            </div>
          </form>

          {/* Sheet Running KPIs */}
          <div className="row g-2 mb-3">
            <div className="col-4">
              <div className="p-2 rounded border text-center">
                <div className="small text-muted">{CATEGORY_META[selectedLedger.account.category]?.creditLabel || 'Credit'}</div>
                <div className="fw-bold fs-6 text-primary">{formatBdt(selectedLedger.account.totalCredit)}</div>
              </div>
            </div>
            <div className="col-4">
              <div className="p-2 rounded border text-center">
                <div className="small text-muted">{CATEGORY_META[selectedLedger.account.category]?.debitLabel || 'Debit'}</div>
                <div className="fw-bold fs-6 text-success">{formatBdt(selectedLedger.account.totalDebit)}</div>
              </div>
            </div>
            <div className="col-4">
              <div className="p-2 rounded border text-center">
                <div className="small text-muted">Net Closing Balance</div>
                <div className={`fw-bold fs-6 ${selectedLedger.account.balance < 0 ? 'text-success' : 'text-danger'}`}>
                  {formatBdt(selectedLedger.account.balance)}
                </div>
              </div>
            </div>
          </div>

          {/* Excel-Style Spreadsheet Ledger Table + Inline Row Entry */}
          {ledgerLoading ? (
            <div className="text-center py-4 text-muted">Loading sheet rows...</div>
          ) : (
            <form onSubmit={handleAddInlineRow}>
              <div className="finance-sheet-wrapper border rounded" tabIndex={0} role="region" aria-label="Subsidiary account ledger rows">
                <table className="table table-sm table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Memo / Vch</th>
                      <th>Particulars / Description</th>
                      <th>Kind</th>
                      <th>Month</th>
                      <th className="text-end">Qty × Rate</th>
                      <th>Site</th>
                      <th>Method</th>
                      <th className="text-end">{CATEGORY_META[selectedLedger.account.category]?.creditLabel || 'Credit (৳)'}</th>
                      <th className="text-end">{CATEGORY_META[selectedLedger.account.category]?.debitLabel || 'Debit (৳)'}</th>
                      <th className="text-end">Balance (৳)</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedLedger.transactions.map((t) => (
                      editingTxId === t.id && editTxForm ? (
                        <tr key={t.id} className="table-warning">
                          <td>
                            <input
                              type="date"
                              className="form-control form-control-sm finance-inline-cell"
                              value={editTxForm.entryDate}
                              onChange={(e) => setEditTxForm({ ...editTxForm, entryDate: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="form-control form-control-sm finance-inline-cell"
                              value={editTxForm.voucherNo}
                              onChange={(e) => setEditTxForm({ ...editTxForm, voucherNo: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              style={{ minWidth: '170px' }}
                              value={editTxForm.description}
                              onChange={(e) => setEditTxForm({ ...editTxForm, description: e.target.value })}
                              required
                            />
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm finance-inline-cell"
                              value={editTxForm.entryKind}
                              onChange={(e) => setEditTxForm({ ...editTxForm, entryKind: e.target.value })}
                            >
                              <option value="">Auto</option>
                              {ENTRY_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
                            </select>
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm finance-inline-cell"
                              value={editTxForm.periodMonth}
                              onChange={(e) => setEditTxForm({ ...editTxForm, periodMonth: e.target.value })}
                            >
                              <option value="">—</option>
                              {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                            </select>
                          </td>
                          <td>
                            <div className="d-flex gap-1">
                              <input
                                type="number"
                                step="0.01"
                                placeholder="Qty"
                                className="form-control form-control-sm"
                                style={{ width: '58px' }}
                                value={editTxForm.unitQty}
                                onChange={(e) => setEditTxForm({ ...editTxForm, unitQty: e.target.value })}
                              />
                              <input
                                type="number"
                                step="0.01"
                                placeholder="Rate"
                                className="form-control form-control-sm"
                                style={{ width: '74px' }}
                                value={editTxForm.unitRate}
                                onChange={(e) => setEditTxForm({ ...editTxForm, unitRate: e.target.value })}
                              />
                            </div>
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm finance-inline-cell"
                              value={editTxForm.buildingId}
                              onChange={(e) => setEditTxForm({ ...editTxForm, buildingId: e.target.value })}
                            >
                              <option value="">None</option>
                              {buildings.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                            </select>
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm finance-inline-cell"
                              value={editTxForm.paymentMethod}
                              onChange={(e) => setEditTxForm({ ...editTxForm, paymentMethod: e.target.value })}
                            >
                              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                            </select>
                          </td>
                          <td>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              className="form-control form-control-sm text-end finance-inline-cell"
                              value={editTxForm.creditAmount}
                              onChange={(e) => setEditTxForm({ ...editTxForm, creditAmount: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              className="form-control form-control-sm text-end finance-inline-cell"
                              value={editTxForm.debitAmount}
                              onChange={(e) => setEditTxForm({ ...editTxForm, debitAmount: e.target.value })}
                            />
                          </td>
                          <td className="text-end text-muted small">—</td>
                          <td className="text-end text-nowrap">
                            <button type="button" className="btn btn-sm btn-success me-1" onClick={handleSaveInlineEdit} disabled={savingEditRow}>
                              Save
                            </button>
                            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setEditingTxId(null)}>
                              Cancel
                            </button>
                          </td>
                        </tr>
                      ) : (
                        <tr key={t.id}>
                          <td className="text-nowrap small">{String(t.entryDate).slice(0, 10)}</td>
                          <td className="font-monospace small">{t.voucherNo || '—'}</td>
                          <td className="small">{t.description}</td>
                          <td>
                            <span className="badge bg-secondary bg-opacity-10 text-body">{t.entryKind || '—'}</span>
                          </td>
                          <td className="small text-muted">{t.periodMonth || '—'}</td>
                          <td className="text-end small text-muted text-nowrap">
                            {t.unitQty && t.unitRate ? `${t.unitQty} × ${Number(t.unitRate).toLocaleString()}` : '—'}
                          </td>
                          <td className="small text-muted">{t.buildingName || '—'}</td>
                          <td className="small">{t.paymentMethod}</td>
                          <td className="text-end fw-semibold text-primary text-nowrap">
                            {t.creditAmount > 0 ? formatBdt(t.creditAmount) : '—'}
                          </td>
                          <td className="text-end fw-semibold text-success text-nowrap">
                            {t.debitAmount > 0 ? formatBdt(t.debitAmount) : '—'}
                          </td>
                          <td className={`text-end fw-bold text-nowrap ${t.runningBalance < 0 ? 'text-success' : 'text-danger'}`}>
                            {formatBdt(t.runningBalance)}
                          </td>
                          <td className="text-end text-nowrap">
                            <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => startInlineEdit(t)} title="Edit row">
                              <i className="bi bi-pencil" />
                            </button>
                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleDeleteVoucher(t)} title="Delete row">
                              <i className="bi bi-trash" />
                            </button>
                          </td>
                        </tr>
                      )
                    ))}

                    {/* Excel Spreadsheet Bottom Inline "+ Add Row" Bar */}
                    <tr style={{ backgroundColor: 'rgba(2, 132, 199, 0.06)' }}>
                      <td>
                        <input
                          type="date"
                          className="form-control form-control-sm finance-inline-cell"
                          value={newRow.entryDate}
                          onChange={(e) => setNewRow({ ...newRow, entryDate: e.target.value })}
                          aria-label="New row date"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          placeholder="Memo #"
                          className="form-control form-control-sm finance-inline-cell"
                          value={newRow.voucherNo}
                          onChange={(e) => setNewRow({ ...newRow, voucherNo: e.target.value })}
                          aria-label="New row memo or voucher number"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          placeholder="Bill / Cash / Advance particulars..."
                          className="form-control form-control-sm"
                          style={{ minWidth: '170px' }}
                          value={newRow.description}
                          onChange={(e) => setNewRow({ ...newRow, description: e.target.value })}
                          aria-label="New row description"
                          required
                        />
                      </td>
                      <td>
                        <select
                          className="form-select form-select-sm finance-inline-cell"
                          value={newRow.entryKind}
                          onChange={(e) => setNewRow({ ...newRow, entryKind: e.target.value })}
                          aria-label="Entry kind"
                        >
                          {ENTRY_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
                        </select>
                      </td>
                      <td>
                        <select
                          className="form-select form-select-sm finance-inline-cell"
                          value={newRow.periodMonth}
                          onChange={(e) => setNewRow({ ...newRow, periodMonth: e.target.value })}
                          aria-label="Period month"
                        >
                          <option value="">Month</option>
                          {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </td>
                      <td>
                        <div className="d-flex gap-1">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="Qty"
                            className="form-control form-control-sm"
                            style={{ width: '58px' }}
                            value={newRow.unitQty}
                            onChange={(e) => {
                              const q = e.target.value;
                              const r = Number(newRow.unitRate || 0);
                              setNewRow({
                                ...newRow,
                                unitQty: q,
                                creditAmount: q && r ? String(Math.round(Number(q) * r * 100) / 100) : newRow.creditAmount,
                              });
                            }}
                            aria-label="Unit quantity"
                          />
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="Rate"
                            className="form-control form-control-sm"
                            style={{ width: '74px' }}
                            value={newRow.unitRate}
                            onChange={(e) => {
                              const r = e.target.value;
                              const q = Number(newRow.unitQty || 0);
                              setNewRow({
                                ...newRow,
                                unitRate: r,
                                creditAmount: q && r ? String(Math.round(q * Number(r) * 100) / 100) : newRow.creditAmount,
                              });
                            }}
                            aria-label="Unit rate"
                          />
                        </div>
                      </td>
                      <td>
                        <select
                          className="form-select form-select-sm finance-inline-cell"
                          value={newRow.buildingId}
                          onChange={(e) => setNewRow({ ...newRow, buildingId: e.target.value })}
                          aria-label="Project site"
                        >
                          <option value="">Site</option>
                          {buildings.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                        </select>
                      </td>
                      <td>
                        <select
                          className="form-select form-select-sm finance-inline-cell"
                          value={newRow.paymentMethod}
                          onChange={(e) => setNewRow({ ...newRow, paymentMethod: e.target.value })}
                          aria-label="Payment method"
                        >
                          {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Cr 0"
                          className="form-control form-control-sm text-end finance-inline-cell"
                          value={newRow.creditAmount}
                          onChange={(e) => setNewRow({ ...newRow, creditAmount: e.target.value })}
                          aria-label="Credit amount"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Dr 0"
                          className="form-control form-control-sm text-end finance-inline-cell"
                          value={newRow.debitAmount}
                          onChange={(e) => setNewRow({ ...newRow, debitAmount: e.target.value })}
                          aria-label="Debit amount"
                        />
                      </td>
                      <td className="text-end small text-muted">Auto</td>
                      <td className="text-end">
                        <button type="submit" className="btn btn-sm btn-primary rounded-pill px-3 text-nowrap" disabled={savingNewRow}>
                          {savingNewRow ? '...' : '+ Add Row'}
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Official Excel Sign-off Strip */}
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-3 pt-2 border-top small text-muted">
                <div>Total Rows: <strong>{selectedLedger.transactions.length}</strong></div>
                <div className="d-flex flex-wrap gap-4">
                  <span>Accountant: ___________</span>
                  <span>Auditor / Inspector: ___________</span>
                  <span>Managing Director: ___________</span>
                  <span>Chairman: ___________</span>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 4. Master Balance Sheet View */}
      {activeTab === 'master' && !selectedLedger && (
        <div className="d-flex flex-column gap-4">
          {/* 6 Excel Workbooks Summary Cards */}
          <div className="row g-3">
            {Object.entries(CATEGORY_META).map(([catKey, meta]) => {
              const c = categoryTotals[catKey] || { accountCount: 0, totalCredit: 0, totalDebit: 0, netBalance: 0 };
              const targetTab = catKey.startsWith('Director') ? 'Director' : catKey;
              return (
                <div key={catKey} className="col-12 col-sm-6 col-xl-4">
                  <button
                    type="button"
                    className="glass-card w-100 h-100 p-3 text-start border hover-lift"
                    onClick={() => {
                      if (catKey.startsWith('Director')) setDirectorSubBook(catKey);
                      switchTab(targetTab);
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className={`badge border ${meta.badge}`}>{meta.label}</span>
                      <span className="small text-muted fw-semibold">{c.accountCount} sheets</span>
                    </div>
                    <div className="fs-5 fw-bold">{formatBdt(c.netBalance)}</div>
                    <div className="d-flex justify-content-between small text-muted mt-2 pt-2 border-top">
                      <span>Cr: {formatBdt(c.totalCredit)}</span>
                      <span>Dr: {formatBdt(c.totalDebit)}</span>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Monthly Pending / Payment Requirement Summary (Reproducing Payable Sheet1) */}
          <div className="glass-card p-3 p-md-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h5 className="fw-bold mb-0"><i className="bi bi-calendar2-check me-2 text-primary" />Monthly Pending & Payment Sheet</h5>
                <div className="small text-muted">Active Contractor Dues, Staff Payroll Dues, and Investor Profit Dues (mirrors Workbook Summary Sheet)</div>
              </div>
            </div>
            <div className="row g-3">
              {[
                { title: 'Contractors & Suppliers Due', rows: (monthlyDue?.contractors || []).filter((r) => r.balance !== 0), tab: 'Payable' },
                { title: 'Staff Salary Due / Advances', rows: (monthlyDue?.staff || []).filter((r) => r.balance !== 0), tab: 'Salary' },
                { title: 'Investor Profit Due', rows: (monthlyDue?.profitShares || []).filter((r) => r.balance !== 0), tab: 'InvestmentProfit' },
              ].map((section) => (
                <div key={section.title} className="col-12 col-lg-4">
                  <div className="border rounded p-3 h-100">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h6 className="fw-bold mb-0">{section.title}</h6>
                      <button type="button" className="btn btn-sm btn-link p-0" onClick={() => switchTab(section.tab)}>
                        Open Book
                      </button>
                    </div>
                    <div className="table-responsive" style={{ maxHeight: '280px' }}>
                      <table className="table table-sm align-middle mb-0">
                        <tbody>
                          {section.rows.length === 0 ? (
                            <tr><td className="text-muted small py-3 text-center">No pending balances.</td></tr>
                          ) : section.rows.map((r) => (
                            <tr key={r.id}>
                              <td className="small">
                                <button
                                  type="button"
                                  className="btn btn-link btn-sm p-0 text-start fw-semibold text-decoration-none"
                                  onClick={() => openLedgerSheet(r.id)}
                                >
                                  {r.accountCode}. {r.accountName}
                                </button>
                              </td>
                              <td className={`text-end small fw-bold text-nowrap ${r.balance < 0 ? 'text-success' : 'text-danger'}`}>
                                {formatBdt(r.balance)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Site-Wise Costing Table */}
          <div className="glass-card p-0 overflow-hidden">
            <div className="p-3 border-bottom fw-bold">
              <i className="bi bi-building me-2 text-primary" />Project Site Costing Breakdown
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Project / Site</th>
                    <th className="text-end">Contractor Bills (Cr)</th>
                    <th className="text-end">Paid (Dr)</th>
                    <th className="text-end">Net Payable / Adv</th>
                    <th className="text-end">Site Salary Paid</th>
                    <th className="text-end">Vouchers</th>
                  </tr>
                </thead>
                <tbody>
                  {(summary?.projectBreakdown || []).map((p) => (
                    <tr key={p.buildingId}>
                      <td className="fw-bold">{p.buildingName}</td>
                      <td className="text-end">{formatBdt(p.payableBilled)}</td>
                      <td className="text-end">{formatBdt(p.payablePaid)}</td>
                      <td className={`text-end fw-bold ${p.payableNet < 0 ? 'text-success' : 'text-danger'}`}>{formatBdt(p.payableNet)}</td>
                      <td className="text-end">{formatBdt(p.salaryDisbursed)}</td>
                      <td className="text-end">{p.voucherCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. Individual Workbook Summary Register (Payable, Investment, Profit, Director Capital/Bonus, Salary, Receivable) */}
      {activeTab !== 'master' && activeTab !== 'vouchers' && !selectedLedger && (
        <div className="glass-card p-0 overflow-hidden">
          <div className="p-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <h5 className="fw-bold mb-0">{activeMeta.label} Register</h5>
              <small className="text-muted">Click any party&apos;s &quot;Open Sheet&quot; button to view and add dated Excel rows inline</small>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-3">
              {activeTab === 'Director' && (
                <div className="btn-group btn-group-sm" role="group" aria-label="Director Share Books">
                  <button
                    type="button"
                    className={`btn ${directorSubBook === 'DirectorCapital' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setDirectorSubBook('DirectorCapital')}
                  >
                    Share Capital Book
                  </button>
                  <button
                    type="button"
                    className={`btn ${directorSubBook === 'DirectorBonus' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setDirectorSubBook('DirectorBonus')}
                  >
                    Capital Bonus Book
                  </button>
                </div>
              )}

              <div className="form-check form-switch mb-0">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="hideZeroSwitch"
                  checked={hideZero}
                  onChange={(e) => setHideZero(e.target.checked)}
                />
                <label className="form-check-label small" htmlFor="hideZeroSwitch">Hide ৳0 rows</label>
              </div>
            </div>
          </div>

          <div className="finance-sheet-wrapper" tabIndex={0} role="region" aria-label={`${activeMeta.label} register table`}>
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Sl / Code</th>
                  <th>Party / Person Name</th>
                  <th>{activeMeta.workLabel}</th>
                  <th>Company</th>
                  <th>Linked Site</th>
                  <th className="text-end">{activeMeta.creditLabel}</th>
                  <th className="text-end">{activeMeta.debitLabel}</th>
                  <th className="text-end">Closing Balance</th>
                  <th>Status</th>
                  <th className="text-end">Manage</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={10} className="text-center py-5 text-muted">Loading workbook register...</td></tr>
                ) : accounts.length === 0 ? (
                  <tr><td colSpan={10} className="text-center py-5 text-muted">No accounts in this workbook yet. Click &quot;+ New Party&quot; to add one.</td></tr>
                ) : (
                  accounts.map((acc) => {
                    const st = formatBalanceBadge(acc.category, acc.balance);
                    return (
                      <tr key={acc.id}>
                        <td className="font-monospace fw-semibold small">{acc.accountCode}</td>
                        <td>
                          <div className="fw-bold">{acc.accountName}</div>
                          {acc.phone && <div className="small text-muted">{acc.phone}</div>}
                        </td>
                        <td className="small">{acc.designationOrWork || '—'}</td>
                        <td className="small text-muted">{acc.company}</td>
                        <td className="small">{acc.buildingName || '—'}</td>
                        <td className="text-end fw-semibold text-nowrap">{formatBdt(acc.totalCredit)}</td>
                        <td className="text-end fw-semibold text-nowrap">{formatBdt(acc.totalDebit)}</td>
                        <td className={`text-end fw-bold text-nowrap ${acc.balance < 0 ? 'text-success' : ''}`}>
                          {formatBdt(acc.balance)}
                        </td>
                        <td><span className={`badge ${st.cls}`}>{st.text}</span></td>
                        <td className="text-end text-nowrap">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary me-1"
                            onClick={() => openQuickVoucher(acc, 'credit')}
                            title={`Record ${activeMeta.defaultKindCr}`}
                          >
                            +Cr
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-success me-1"
                            onClick={() => openQuickVoucher(acc, 'debit')}
                            title={`Record ${activeMeta.defaultKindDr}`}
                          >
                            -Dr
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-primary me-1"
                            onClick={() => openLedgerSheet(acc.id)}
                          >
                            Open Sheet ({acc.transactionCount})
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary me-1"
                            onClick={() => openEditAccountModal(acc)}
                            title="Edit account fields"
                          >
                            <i className="bi bi-pencil" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteAccount(acc)}
                            title="Delete account"
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {accounts.length > 0 && (
                <tfoot>
                  <tr className="fw-bold" style={{ backgroundColor: 'rgba(148,163,184,0.12)' }}>
                    <td colSpan={5} className="text-end">Total ({accounts.length} sheets) =</td>
                    <td className="text-end text-primary text-nowrap">{formatBdt(registerTotals.credit)}</td>
                    <td className="text-end text-success text-nowrap">{formatBdt(registerTotals.debit)}</td>
                    <td className="text-end text-nowrap">{formatBdt(registerTotals.balance)}</td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* 6. All-Books Voucher Journal */}
      {activeTab === 'vouchers' && !selectedLedger && (
        <div className="glass-card p-0 overflow-hidden">
          <div className="p-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
            <h5 className="fw-bold mb-0">Cross-Book Voucher Journal ({vouchers.length})</h5>
            <div className="d-flex flex-wrap gap-2">
              <select
                className="form-select form-select-sm"
                style={{ width: 'auto' }}
                value={voucherKindFilter}
                onChange={(e) => setVoucherKindFilter(e.target.value)}
                aria-label="Filter by entry kind"
              >
                <option value="">All Kinds</option>
                {ENTRY_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
              <select
                className="form-select form-select-sm"
                style={{ width: 'auto' }}
                value={voucherMonthFilter}
                onChange={(e) => setVoucherMonthFilter(e.target.value)}
                aria-label="Filter by schedule month"
              >
                <option value="">All Schedule Months</option>
                {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>

          <div className="finance-sheet-wrapper" tabIndex={0} role="region" aria-label="Cross-book voucher journal">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Memo / Vch</th>
                  <th>Party / Account</th>
                  <th>Book</th>
                  <th>Description</th>
                  <th>Kind / Month</th>
                  <th>Method</th>
                  <th className="text-end">Credit (৳)</th>
                  <th className="text-end">Debit (৳)</th>
                  <th className="text-end">Sheet</th>
                </tr>
              </thead>
              <tbody>
                {vouchers.length === 0 ? (
                  <tr><td colSpan={10} className="text-center py-5 text-muted">No voucher rows match your filter.</td></tr>
                ) : vouchers.map((v) => (
                  <tr key={v.id}>
                    <td className="text-nowrap small">{String(v.entryDate).slice(0, 10)}</td>
                    <td className="font-monospace small">{v.voucherNo || '—'}</td>
                    <td className="small fw-semibold">{v.accountCode}. {v.accountName}</td>
                    <td className="small text-muted">{v.category}</td>
                    <td className="small">{v.description}</td>
                    <td className="small">{v.entryKind || '—'}{v.periodMonth ? ` (${v.periodMonth})` : ''}</td>
                    <td className="small">{v.paymentMethod}</td>
                    <td className="text-end fw-semibold text-primary text-nowrap">{v.creditAmount > 0 ? formatBdt(v.creditAmount) : '—'}</td>
                    <td className="text-end fw-semibold text-success text-nowrap">{v.debitAmount > 0 ? formatBdt(v.debitAmount) : '—'}</td>
                    <td className="text-end">
                      <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => openLedgerSheet(v.accountId)}>
                        Sheet
                      </button>
                    </td>
                  </tr>
                ))}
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
                <h5 className="modal-title fw-bold">{accountForm.id ? 'Edit Ledger Account' : 'Create Ledger Account'}</h5>
                <button type="button" className="btn-close" onClick={() => setShowAccountModal(false)} aria-label="Close" />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-12 col-sm-4">
                    <label className="form-label fw-semibold">Sl / Account Code</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Auto if blank"
                      value={accountForm.accountCode}
                      onChange={(e) => setAccountForm({ ...accountForm, accountCode: e.target.value })}
                    />
                  </div>
                  <div className="col-12 col-sm-8">
                    <label className="form-label fw-semibold">Party / Person Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={accountForm.accountName}
                      onChange={(e) => setAccountForm({ ...accountForm, accountName: e.target.value })}
                    />
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Workbook Category</label>
                    <select
                      className="form-select"
                      value={accountForm.category}
                      onChange={(e) => setAccountForm({ ...accountForm, category: e.target.value })}
                    >
                      {Object.entries(CATEGORY_META).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Company</label>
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
                    <label className="form-label fw-semibold">Linked Building / Site</label>
                    <select
                      className="form-select"
                      value={accountForm.buildingId}
                      onChange={(e) => setAccountForm({ ...accountForm, buildingId: e.target.value })}
                    >
                      <option value="">General / Head Office</option>
                      {buildings.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                    </select>
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Work / Designation</label>
                    <input
                      type="text"
                      className="form-control"
                      value={accountForm.designationOrWork}
                      onChange={(e) => setAccountForm({ ...accountForm, designationOrWork: e.target.value })}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Phone</label>
                    <input
                      type="text"
                      className="form-control"
                      value={accountForm.phone}
                      onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Fiscal Period</label>
                    <input
                      type="text"
                      className="form-control"
                      value={accountForm.fiscalPeriod}
                      onChange={(e) => setAccountForm({ ...accountForm, fiscalPeriod: e.target.value })}
                    />
                  </div>
                  {!accountForm.id && (
                    <>
                      <div className="col-6">
                        <label className="form-label fw-semibold">Opening Credit (৳)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          className="form-control"
                          value={accountForm.openingCredit}
                          onChange={(e) => setAccountForm({ ...accountForm, openingCredit: e.target.value })}
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label fw-semibold">Opening Debit / Paid (৳)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          className="form-control"
                          value={accountForm.openingDebit}
                          onChange={(e) => setAccountForm({ ...accountForm, openingDebit: e.target.value })}
                        />
                      </div>
                    </>
                  )}
                  <div className="col-12">
                    <label className="form-label fw-semibold">Notes</label>
                    <input
                      type="text"
                      className="form-control"
                      value={accountForm.notes}
                      onChange={(e) => setAccountForm({ ...accountForm, notes: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer border-top">
                <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setShowAccountModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary rounded-pill px-4 fw-semibold" disabled={savingAccount}>
                  {savingAccount ? 'Saving...' : 'Save Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Voucher Modal (+Cr / -Dr from register row) */}
      {showVoucherModal && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(10, 14, 24, 0.72)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <form
              className="modal-content glass-card"
              style={{ backgroundColor: 'var(--bg-body)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' }}
              onSubmit={handleSaveVoucherModal}
            >
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">Record Voucher Row</h5>
                <button type="button" className="btn-close" onClick={() => setShowVoucherModal(false)} aria-label="Close" />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={voucherForm.entryDate}
                      onChange={(e) => setVoucherForm({ ...voucherForm, entryDate: e.target.value })}
                    />
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Memo / Voucher #</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Memo-4205"
                      value={voucherForm.voucherNo}
                      onChange={(e) => setVoucherForm({ ...voucherForm, voucherNo: e.target.value })}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-semibold">Particulars / Description *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={voucherForm.description}
                      onChange={(e) => setVoucherForm({ ...voucherForm, description: e.target.value })}
                    />
                  </div>
                  <div className="col-6 col-sm-4">
                    <label className="form-label fw-semibold">Entry Kind</label>
                    <select
                      className="form-select"
                      value={voucherForm.entryKind}
                      onChange={(e) => setVoucherForm({ ...voucherForm, entryKind: e.target.value })}
                    >
                      {ENTRY_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
                    </select>
                  </div>
                  <div className="col-6 col-sm-4">
                    <label className="form-label fw-semibold">Period Month</label>
                    <select
                      className="form-select"
                      value={voucherForm.periodMonth}
                      onChange={(e) => setVoucherForm({ ...voucherForm, periodMonth: e.target.value })}
                    >
                      <option value="">None</option>
                      {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div className="col-12 col-sm-4">
                    <label className="form-label fw-semibold">Payment Method</label>
                    <select
                      className="form-select"
                      value={voucherForm.paymentMethod}
                      onChange={(e) => setVoucherForm({ ...voucherForm, paymentMethod: e.target.value })}
                    >
                      {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Qty (Optional)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control"
                      value={voucherForm.unitQty}
                      onChange={(e) => {
                        const q = e.target.value;
                        const r = Number(voucherForm.unitRate || 0);
                        setVoucherForm({
                          ...voucherForm,
                          unitQty: q,
                          creditAmount: q && r ? String(Math.round(Number(q) * r * 100) / 100) : voucherForm.creditAmount,
                        });
                      }}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Rate (৳, Optional)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control"
                      value={voucherForm.unitRate}
                      onChange={(e) => {
                        const r = e.target.value;
                        const q = Number(voucherForm.unitQty || 0);
                        setVoucherForm({
                          ...voucherForm,
                          unitRate: r,
                          creditAmount: q && r ? String(Math.round(q * Number(r) * 100) / 100) : voucherForm.creditAmount,
                        });
                      }}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Credit / Payable (৳)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control"
                      value={voucherForm.creditAmount}
                      onChange={(e) => setVoucherForm({ ...voucherForm, creditAmount: e.target.value })}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Debit / Cash Paid (৳)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-control"
                      value={voucherForm.debitAmount}
                      onChange={(e) => setVoucherForm({ ...voucherForm, debitAmount: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer border-top">
                <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setShowVoucherModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary rounded-pill px-4 fw-semibold" disabled={savingVoucher}>
                  {savingVoucher ? 'Saving...' : 'Save Row'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
