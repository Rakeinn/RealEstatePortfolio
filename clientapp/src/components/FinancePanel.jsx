import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '../api/client';
import PdfExportBar from './PdfExportBar';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Cheque', 'Journal / Bill', 'Adjustment'];

const ENTRY_KINDS = [
  'Bill', 'Cash', 'Investment', 'Withdrawal', 'Profit',
  'Capital', 'Bonus', 'Salary', 'Advance', 'Receivable', 'Collection',
];

const WORKBOOK_TABS = [
  { id: 'master', label: 'Overview & Dues', icon: 'bi-grid-1x2-fill', category: '' },
  { id: 'Payable', label: 'Contractors Payable', icon: 'bi-truck', category: 'Payable' },
  { id: 'Investment', label: 'Investors', icon: 'bi-piggy-bank', category: 'Investment' },
  { id: 'InvestmentProfit', label: 'Inv. Profit', icon: 'bi-graph-up-arrow', category: 'InvestmentProfit' },
  { id: 'Director', label: 'Director Capital & Bonus', icon: 'bi-award', category: 'DirectorCapital' },
  { id: 'Salary', label: 'Staff Salary', icon: 'bi-people-fill', category: 'Salary' },
  { id: 'Receivable', label: 'Receivables', icon: 'bi-house-check', category: 'Receivable' },
  { id: 'vouchers', label: 'All Vouchers', icon: 'bi-journal-text', category: '' },
];

const CATEGORY_META = {
  Payable: {
    label: 'Contractors & Suppliers Payable',
    creditLabel: 'Bills / Payable',
    debitLabel: 'Paid / Cash',
    crBtn: '+ Bill',
    drBtn: '- Pay',
    balancePositiveLabel: 'Due Payable',
    balanceNegativeLabel: 'Advance Paid',
    workLabel: 'Work / Supply',
    defaultKindCr: 'Bill',
    defaultKindDr: 'Cash',
    presets: [
      { label: 'Cash Paid', description: 'Cash Account Payment', entryKind: 'Cash', paymentMethod: 'Cash', side: 'dr' },
      { label: 'Bank Paid', description: 'Bank Transfer Payment', entryKind: 'Cash', paymentMethod: 'Bank Transfer', side: 'dr' },
      { label: 'Memo / Bill', description: 'Material / Contractor Bill', entryKind: 'Bill', paymentMethod: 'Journal / Bill', side: 'cr' },
    ],
  },
  Investment: {
    label: 'Investors Principal',
    creditLabel: 'Invested',
    debitLabel: 'Withdrawn',
    crBtn: '+ Deposit',
    drBtn: '- Withdraw',
    balancePositiveLabel: 'Active Principal',
    balanceNegativeLabel: 'Overdrawn',
    workLabel: 'Portfolio',
    defaultKindCr: 'Investment',
    defaultKindDr: 'Withdrawal',
    presets: [
      { label: 'Deposit', description: 'Investor Principal Deposit', entryKind: 'Investment', paymentMethod: 'Bank Transfer', side: 'cr' },
      { label: 'Withdrawal', description: 'Principal Withdrawal', entryKind: 'Withdrawal', paymentMethod: 'Cash', side: 'dr' },
    ],
  },
  InvestmentProfit: {
    label: 'Investment Profit Share',
    creditLabel: 'Profit Declared',
    debitLabel: 'Profit Paid',
    crBtn: '+ Profit',
    drBtn: '- Pay',
    balancePositiveLabel: 'Profit Due',
    balanceNegativeLabel: 'Advance Profit',
    workLabel: 'Basis',
    defaultKindCr: 'Profit',
    defaultKindDr: 'Cash',
    presets: [
      { label: 'Monthly Profit', description: `Monthly Profit - ${MONTHS[new Date().getMonth()]}`, periodMonth: MONTHS[new Date().getMonth()], entryKind: 'Profit', paymentMethod: 'Journal / Bill', side: 'cr' },
      { label: 'Cash Payout', description: 'Cash Profit Payout', entryKind: 'Cash', paymentMethod: 'Cash', side: 'dr' },
    ],
  },
  DirectorCapital: {
    label: 'Director Share Capital',
    creditLabel: 'Paid-in Capital',
    debitLabel: 'Returned',
    crBtn: '+ Capital',
    drBtn: '- Return',
    balancePositiveLabel: 'Capital Held',
    balanceNegativeLabel: 'Receivable',
    workLabel: 'Director Role',
    defaultKindCr: 'Capital',
    defaultKindDr: 'Withdrawal',
    presets: [
      { label: 'Share Capital', description: 'Paid-in Share Capital (Cash)', entryKind: 'Capital', paymentMethod: 'Cash', side: 'cr' },
    ],
  },
  DirectorBonus: {
    label: 'Director Capital Bonus',
    creditLabel: 'Bonus Declared',
    debitLabel: 'Bonus Paid',
    crBtn: '+ Bonus',
    drBtn: '- Pay',
    balancePositiveLabel: 'Bonus Due',
    balanceNegativeLabel: 'Advance Bonus',
    workLabel: 'Director Role',
    defaultKindCr: 'Bonus',
    defaultKindDr: 'Cash',
    presets: [
      { label: 'Bonus Declared', description: 'Director Share Capital Bonus', entryKind: 'Bonus', paymentMethod: 'Journal / Bill', side: 'cr' },
      { label: 'Bonus Paid', description: 'Cash Bonus Payment', entryKind: 'Cash', paymentMethod: 'Cash', side: 'dr' },
    ],
  },
  Salary: {
    label: 'Staff Salary & Allowances',
    creditLabel: 'Salary Due',
    debitLabel: 'Cash / Advance',
    crBtn: '+ Salary',
    drBtn: '- Pay',
    balancePositiveLabel: 'Salary Due',
    balanceNegativeLabel: 'Advance Taken',
    workLabel: 'Designation',
    defaultKindCr: 'Salary',
    defaultKindDr: 'Cash',
    presets: [
      { label: 'Monthly Salary', description: `Monthly Salary Accrued - ${MONTHS[new Date().getMonth()]}`, periodMonth: MONTHS[new Date().getMonth()], entryKind: 'Salary', paymentMethod: 'Journal / Bill', side: 'cr' },
      { label: 'Cash Paid', description: 'Cash Salary Payment', entryKind: 'Cash', paymentMethod: 'Cash', side: 'dr' },
      { label: 'Advance (Ogriim)', description: 'Advance Salary Payment', entryKind: 'Advance', paymentMethod: 'Cash', side: 'dr' },
    ],
  },
  Receivable: {
    label: 'Client Flat Receivables',
    creditLabel: 'Billed',
    debitLabel: 'Collected',
    crBtn: '+ Installment',
    drBtn: '- Collect',
    balancePositiveLabel: 'Due from Client',
    balanceNegativeLabel: 'Advance Credit',
    workLabel: 'Flat / Unit',
    defaultKindCr: 'Receivable',
    defaultKindDr: 'Collection',
    presets: [
      { label: 'Installment Billed', description: 'Client Installment Billed', entryKind: 'Receivable', paymentMethod: 'Journal / Bill', side: 'cr' },
      { label: 'Collected', description: 'Client Payment Received', entryKind: 'Collection', paymentMethod: 'Bank Transfer', side: 'dr' },
    ],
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
  if (val === 0) return { text: 'Settled', cls: 'bg-secondary bg-opacity-10 text-secondary' };
  const meta = CATEGORY_META[category];
  if (val > 0) {
    const isEquity = category === 'Investment' || category === 'DirectorCapital';
    return {
      text: meta?.balancePositiveLabel || 'Due',
      cls: isEquity ? 'bg-primary bg-opacity-10 text-primary' : 'bg-danger bg-opacity-10 text-danger',
    };
  }
  return {
    text: meta?.balanceNegativeLabel || 'Advance',
    cls: 'bg-success bg-opacity-10 text-success',
  };
}

function applyQtyRate(prev, field, value) {
  const next = { ...prev, [field]: value };
  const q = Number(field === 'unitQty' ? value : prev.unitQty || 0);
  const r = Number(field === 'unitRate' ? value : prev.unitRate || 0);
  if (q > 0 && r > 0) {
    next.creditAmount = String(Math.round(q * r * 100) / 100);
  }
  return next;
}

/**
 * Business-focused Finance & Accounting workspace for Recent Living Ltd & Recent Properties Ltd.
 * Covers all 6 company workbooks (Payables, Investments, Investment Profit, Director Share Capital,
 * Director Capital Bonus, Salary & Allowances) plus Client Receivables with clear one-click dues settlement,
 * collapsible party info editor, inline transaction add/edit, and Monthly/Yearly/All PDF & CSV exports.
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

  // Selected Ledger Sheet View
  const [selectedLedger, setSelectedLedger] = useState(null);
  const [showProfileEditor, setShowProfileEditor] = useState(false);
  const [sheetHeaderForm, setSheetHeaderForm] = useState(null);
  const [savingHeader, setSavingHeader] = useState(false);
  const [ledgerLoading, setLedgerLoading] = useState(false);

  // Inline Quick Entry Row inside Ledger View
  const [newRow, setNewRow] = useState(createEmptyRow('Payable'));
  const [showQtyRate, setShowQtyRate] = useState(false);
  const [savingNewRow, setSavingNewRow] = useState(false);

  // Inline Edit Existing Row
  const [editingTxId, setEditingTxId] = useState(null);
  const [editTxForm, setEditTxForm] = useState(null);
  const [savingEditRow, setSavingEditRow] = useState(false);

  // Modals
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountForm, setAccountForm] = useState(createDefaultAccountForm('Payable'));

  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [savingVoucher, setSavingVoucher] = useState(false);
  const [voucherForm, setVoucherForm] = useState(createDefaultVoucherForm(''));

  const activeCategory = useMemo(() => {
    if (activeTab === 'Director') return directorSubBook;
    if (activeTab === 'master' || activeTab === 'vouchers') return '';
    return activeTab;
  }, [activeTab, directorSubBook]);

  const activeMeta = CATEGORY_META[activeCategory] || CATEGORY_META.Payable;

  function createDefaultAccountForm(cat) {
    return {
      id: null,
      accountCode: '',
      accountName: '',
      category: cat || 'Payable',
      company: cat === 'DirectorCapital' || cat === 'DirectorBonus' ? 'Recent Properties Ltd' : 'Recent Living Ltd',
      buildingId: '',
      designationOrWork: '',
      phone: '',
      fiscalPeriod: cat === 'Salary' ? '2026-2027' : cat?.startsWith('Director') ? '2019-2020' : '2024-2025',
      notes: '',
      isActive: true,
      openingCredit: '',
      openingDebit: '',
    };
  }

  function createDefaultVoucherForm(accountId, cat = 'Payable', mode = 'debit') {
    const meta = CATEGORY_META[cat] || CATEGORY_META.Payable;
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

  function createEmptyRow(cat = 'Payable') {
    const meta = CATEGORY_META[cat] || CATEGORY_META.Payable;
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
      showToast?.(err.message || 'Failed to load finance & accounting data.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [activeCategory, filterCompany, filterBuildingId, searchTerm, hideZero, voucherKindFilter, voucherMonthFilter, showToast]);

  useEffect(() => {
    loadFinanceData();
  }, [loadFinanceData]);

  const openLedgerSheet = async (accountId) => {
    setLedgerLoading(true);
    setShowProfileEditor(false);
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
      setShowQtyRate(a.category === 'Payable');
    } catch (err) {
      showToast?.(err.message || 'Failed to open ledger.', 'danger');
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
      showToast?.('Party details saved.');
      setShowProfileEditor(false);
      await Promise.all([loadFinanceData(), openLedgerSheet(sheetHeaderForm.id)]);
    } catch (err) {
      showToast?.(err.message || 'Failed to save party details.', 'danger');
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
        description: newRow.description || `${newRow.entryKind || 'Entry'}${newRow.periodMonth ? ` - ${newRow.periodMonth}` : ''}`,
        paymentMethod: newRow.paymentMethod,
        entryKind: newRow.entryKind || null,
        periodMonth: newRow.periodMonth || null,
        unitQty: qty,
        unitRate: rate,
        creditAmount: cr,
        debitAmount: dr,
        notes: newRow.notes || null,
      });
      showToast?.('Transaction saved.');
      await Promise.all([loadFinanceData(), openLedgerSheet(acc.id)]);
    } catch (err) {
      showToast?.(err.message || 'Failed to save transaction.', 'danger');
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
      showToast?.('Transaction updated.');
      setEditingTxId(null);
      setEditTxForm(null);
      await loadFinanceData();
      if (selectedLedger?.account?.id === Number(editTxForm.accountId)) {
        await openLedgerSheet(selectedLedger.account.id);
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to update transaction.', 'danger');
    } finally {
      setSavingEditRow(false);
    }
  };

  const handleDeleteVoucher = async (tx) => {
    if (!window.confirm(`Delete "${tx.description}" (${tx.voucherNo || 'No voucher'})?`)) return;
    try {
      await api.deleteFinanceTransaction(tx.id);
      showToast?.('Voucher deleted.');
      await loadFinanceData();
      if (selectedLedger?.account?.id === tx.accountId) {
        await openLedgerSheet(tx.accountId);
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to delete voucher.', 'danger');
    }
  };

  const openCreateAccountModal = () => {
    setAccountForm(createDefaultAccountForm(activeCategory || 'Payable'));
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
        showToast?.('New party account created.');
      }
      setShowAccountModal(false);
      await loadFinanceData();
    } catch (err) {
      showToast?.(err.message || 'Failed to save account.', 'danger');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleDeleteAccount = async (acc) => {
    if (!window.confirm(`Delete "${acc.accountName}" (${acc.accountCode}) and its ${acc.transactionCount} entries?`)) return;
    try {
      await api.deleteFinanceAccount(acc.id);
      showToast?.('Account deleted.');
      if (selectedLedger?.account?.id === acc.id) setSelectedLedger(null);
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
    } else if (acc?.category === 'Investment') {
      f.description = mode === 'credit' ? 'Investor Principal Deposit' : 'Principal Withdrawal';
    } else if (acc?.category === 'Salary') {
      const m = MONTHS[new Date().getMonth()];
      f.description = mode === 'credit' ? `Monthly Salary Accrued - ${m}` : 'Cash Salary Payment';
      f.periodMonth = mode === 'credit' ? m : '';
    } else if (acc?.category === 'InvestmentProfit') {
      const m = MONTHS[new Date().getMonth()];
      f.description = mode === 'credit' ? `Monthly Profit - ${m}` : 'Cash Profit Payout';
      f.periodMonth = mode === 'credit' ? m : '';
    } else if (acc?.category === 'DirectorBonus') {
      f.description = mode === 'credit' ? 'Director Share Capital Bonus' : 'Cash Bonus Payment';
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
      showToast?.('Voucher recorded.');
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

  const headlineKpis = useMemo(() => {
    const pay = categoryTotals.Payable || { netBalance: 0, totalCredit: 0, totalDebit: 0 };
    const inv = categoryTotals.Investment || { netBalance: 0, totalCredit: 0, totalDebit: 0 };
    const prf = categoryTotals.InvestmentProfit || { netBalance: 0 };
    const sal = categoryTotals.Salary || { netBalance: 0 };
    const dc = categoryTotals.DirectorCapital || { netBalance: 0 };
    const db = categoryTotals.DirectorBonus || { netBalance: 0 };
    return [
      {
        title: 'Active Investor Capital',
        value: inv.netBalance,
        sub: `Invested ${formatBdt(inv.totalCredit)} · Withdrawn ${formatBdt(inv.totalDebit)}`,
        color: 'text-primary',
        tab: 'Investment',
      },
      {
        title: 'Contractor Payables Net',
        value: pay.netBalance,
        sub: `Billed ${formatBdt(pay.totalCredit)} · Paid ${formatBdt(pay.totalDebit)}`,
        color: pay.netBalance < 0 ? 'text-success' : 'text-danger',
        tab: 'Payable',
      },
      {
        title: 'Profit & Salary Payable',
        value: Number(prf.netBalance || 0) + Number(sal.netBalance || 0),
        sub: `Profit ${formatBdt(prf.netBalance)} · Salary ${formatBdt(sal.netBalance)}`,
        color: 'text-warning',
        tab: 'Salary',
      },
      {
        title: 'Director Equity & Bonus',
        value: Number(dc.netBalance || 0) + Number(db.netBalance || 0),
        sub: `Share Capital ${formatBdt(dc.netBalance)} · Bonus ${formatBdt(db.netBalance)}`,
        color: 'text-info',
        tab: 'Director',
      },
    ];
  }, [categoryTotals]);

  const downloadSheetCsv = async (accountId) => {
    try {
      const url = api.getFinanceReportCsvUrl({ accountId });
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `ledger-${accountId}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
      showToast?.('Downloaded CSV ledger.');
    } catch (err) {
      showToast?.(err.message || 'CSV export failed.', 'danger');
    }
  };

  return (
    <div className="fade-in-up">
      {/* Header + Clean Single Control Bar */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
        <div>
          <h2 className="fw-bold font-serif mb-1">Finance &amp; Accounting</h2>
          <p className="text-muted small mb-0">
            Track contractor bills, investor principal &amp; profit, director share capital, staff salary, and site costs.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm rounded-pill px-4 fw-semibold align-self-start align-self-md-center" onClick={openCreateAccountModal}>
          <i className="bi bi-plus-lg me-1" />New Party Account
        </button>
      </div>

      {/* Book Navigation & Filters */}
      <div className="glass-card p-3 mb-3">
        <div className="finance-tablist" role="tablist" aria-label="Accounting Books">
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

        <div className="row g-2 align-items-center mt-2">
          <div className="col-6 col-md-3">
            <select
              className="form-select form-select-sm"
              value={filterCompany}
              onChange={(e) => setFilterCompany(e.target.value)}
              aria-label="Filter by Company"
            >
              <option value="">All Companies</option>
              <option value="Recent Living Ltd">Recent Living Ltd</option>
              <option value="Recent Properties Ltd">Recent Properties Ltd</option>
            </select>
          </div>
          <div className="col-6 col-md-3">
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
          <div className="col-12 col-md-6">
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
        </div>
      </div>

      {/* Monthly / Yearly / All Export Bar */}
      <div className="mb-4">
        <PdfExportBar
          label={activeCategory ? activeMeta.label : 'Finance & Accounting Statement'}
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
              accountId: selectedLedger?.account?.id,
            })
          }
          notify={showToast}
        />
      </div>

      {/* ==================== SELECTED PARTY LEDGER VIEW ==================== */}
      {selectedLedger?.account && sheetHeaderForm && (
        <div className="glass-card p-3 p-md-4 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 pb-3 mb-3 border-bottom">
            <div>
              <div className="small text-muted fw-semibold">
                {sheetHeaderForm.company} · Sheet {sheetHeaderForm.accountCode} · {CATEGORY_META[sheetHeaderForm.category]?.label}
              </div>
              <h4 className="fw-bold font-serif mb-1">{sheetHeaderForm.accountName}</h4>
              <div className="small text-muted">
                {sheetHeaderForm.designationOrWork || 'General Ledger'}
                {selectedLedger.account.buildingName ? ` · Site: ${selectedLedger.account.buildingName}` : ''}
                {sheetHeaderForm.phone ? ` · ${sheetHeaderForm.phone}` : ''}
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className={`btn btn-sm rounded-pill px-3 ${showProfileEditor ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setShowProfileEditor((v) => !v)}
              >
                <i className="bi bi-sliders me-1" />{showProfileEditor ? 'Hide Info Form' : 'Edit Party Info'}
              </button>
              <button type="button" className="btn btn-sm btn-outline-success rounded-pill px-3" onClick={() => downloadSheetCsv(selectedLedger.account.id)}>
                <i className="bi bi-file-earmark-spreadsheet me-1" />Export CSV
              </button>
              <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill px-3" onClick={() => { setSelectedLedger(null); setEditingTxId(null); }}>
                <i className="bi bi-arrow-left me-1" />Back to List
              </button>
            </div>
          </div>

          {/* Collapsible Party Info Form */}
          {showProfileEditor && (
            <form onSubmit={handleSaveSheetHeader} className="row g-2 mb-4 p-3 rounded border" style={{ backgroundColor: 'rgba(148,163,184,0.06)' }}>
              <div className="col-4 col-md-2">
                <label className="form-label small fw-semibold mb-1">Sl / Code</label>
                <input type="text" className="form-control form-control-sm" value={sheetHeaderForm.accountCode} onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, accountCode: e.target.value })} required />
              </div>
              <div className="col-8 col-md-4">
                <label className="form-label small fw-semibold mb-1">Party / Person Name</label>
                <input type="text" className="form-control form-control-sm" value={sheetHeaderForm.accountName} onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, accountName: e.target.value })} required />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small fw-semibold mb-1">{CATEGORY_META[sheetHeaderForm.category]?.workLabel || 'Work / Role'}</label>
                <input type="text" className="form-control form-control-sm" value={sheetHeaderForm.designationOrWork} onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, designationOrWork: e.target.value })} />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small fw-semibold mb-1">Phone</label>
                <input type="text" className="form-control form-control-sm" value={sheetHeaderForm.phone} onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, phone: e.target.value })} />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small fw-semibold mb-1">Company</label>
                <select className="form-select form-select-sm" value={sheetHeaderForm.company} onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, company: e.target.value })}>
                  <option value="Recent Living Ltd">Recent Living Ltd</option>
                  <option value="Recent Properties Ltd">Recent Properties Ltd</option>
                </select>
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small fw-semibold mb-1">Linked Site</label>
                <select className="form-select form-select-sm" value={sheetHeaderForm.buildingId} onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, buildingId: e.target.value })}>
                  <option value="">General / Head Office</option>
                  {buildings.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                </select>
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small fw-semibold mb-1">Notes</label>
                <input type="text" className="form-control form-control-sm" value={sheetHeaderForm.notes} onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, notes: e.target.value })} />
              </div>
              <div className="col-12 col-md-2 d-flex align-items-end">
                <button type="submit" className="btn btn-sm btn-primary w-100 rounded-pill" disabled={savingHeader}>
                  {savingHeader ? 'Saving...' : 'Save Info'}
                </button>
              </div>
            </form>
          )}

          {/* Account Balance Summary Strip */}
          <div className="row g-2 mb-3">
            <div className="col-4">
              <div className="p-2 rounded border text-center">
                <div className="small text-muted">{CATEGORY_META[selectedLedger.account.category]?.creditLabel || 'Credit'}</div>
                <div className="fw-bold fs-5 text-primary">{formatBdt(selectedLedger.account.totalCredit)}</div>
              </div>
            </div>
            <div className="col-4">
              <div className="p-2 rounded border text-center">
                <div className="small text-muted">{CATEGORY_META[selectedLedger.account.category]?.debitLabel || 'Debit'}</div>
                <div className="fw-bold fs-5 text-success">{formatBdt(selectedLedger.account.totalDebit)}</div>
              </div>
            </div>
            <div className="col-4">
              <div className="p-2 rounded border text-center">
                <div className="small text-muted">Closing Balance</div>
                <div className={`fw-bold fs-5 ${selectedLedger.account.balance < 0 ? 'text-success' : 'text-danger'}`}>
                  {formatBdt(selectedLedger.account.balance)}
                </div>
              </div>
            </div>
          </div>

          {/* Clean Quick Entry Bar */}
          <form onSubmit={handleAddInlineRow} className="p-3 rounded border mb-3" style={{ backgroundColor: 'rgba(2, 132, 199, 0.05)' }}>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
              <div className="d-flex flex-wrap align-items-center gap-1">
                <span className="small fw-bold me-1">Quick Add Entry:</span>
                {(CATEGORY_META[selectedLedger.account.category]?.presets || []).map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className="btn btn-sm btn-outline-primary rounded-pill py-0 px-2"
                    onClick={() => setNewRow((prev) => ({
                      ...prev,
                      description: p.description,
                      entryKind: p.entryKind,
                      paymentMethod: p.paymentMethod,
                      periodMonth: p.periodMonth || prev.periodMonth,
                      creditAmount: p.side === 'cr' ? prev.creditAmount : '',
                      debitAmount: p.side === 'dr' ? prev.debitAmount : '',
                    }))}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-sm btn-link p-0 text-decoration-none small"
                onClick={() => setShowQtyRate((v) => !v)}
              >
                {showQtyRate ? 'Hide Qty × Rate' : '+ Use Qty × Rate'}
              </button>
            </div>

            <div className="row g-2 align-items-end">
              <div className="col-6 col-md-2">
                <label className="form-label small mb-0 text-muted">Date</label>
                <input type="date" className="form-control form-control-sm" value={newRow.entryDate} onChange={(e) => setNewRow({ ...newRow, entryDate: e.target.value })} />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label small mb-0 text-muted">Memo / Voucher #</label>
                <input type="text" className="form-control form-control-sm" placeholder="Optional" value={newRow.voucherNo} onChange={(e) => setNewRow({ ...newRow, voucherNo: e.target.value })} />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label small mb-0 text-muted">Particulars / Description *</label>
                <input type="text" className="form-control form-control-sm" placeholder="e.g. Brick Memo, Cash Paid..." value={newRow.description} onChange={(e) => setNewRow({ ...newRow, description: e.target.value })} required />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label small mb-0 text-muted">Method</label>
                <select className="form-select form-select-sm" value={newRow.paymentMethod} onChange={(e) => setNewRow({ ...newRow, paymentMethod: e.target.value })}>
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label small mb-0 text-muted">Month (Optional)</label>
                <select className="form-select form-select-sm" value={newRow.periodMonth} onChange={(e) => setNewRow({ ...newRow, periodMonth: e.target.value })}>
                  <option value="">None</option>
                  {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>

              {showQtyRate && (
                <>
                  <div className="col-6 col-md-2">
                    <label className="form-label small mb-0 text-muted">Qty</label>
                    <input type="number" step="0.01" min="0" className="form-control form-control-sm" placeholder="e.g. 10" value={newRow.unitQty} onChange={(e) => setNewRow((p) => applyQtyRate(p, 'unitQty', e.target.value))} />
                  </div>
                  <div className="col-6 col-md-2">
                    <label className="form-label small mb-0 text-muted">Unit Rate (৳)</label>
                    <input type="number" step="0.01" min="0" className="form-control form-control-sm" placeholder="e.g. 23000" value={newRow.unitRate} onChange={(e) => setNewRow((p) => applyQtyRate(p, 'unitRate', e.target.value))} />
                  </div>
                </>
              )}

              <div className="col-6 col-md-2">
                <label className="form-label small mb-0 text-muted">Site</label>
                <select className="form-select form-select-sm" value={newRow.buildingId} onChange={(e) => setNewRow({ ...newRow, buildingId: e.target.value })}>
                  <option value="">Default</option>
                  {buildings.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                </select>
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label small mb-0 text-primary fw-semibold">Credit / Bill (৳)</label>
                <input type="number" step="0.01" min="0" className="form-control form-control-sm" placeholder="0" value={newRow.creditAmount} onChange={(e) => setNewRow({ ...newRow, creditAmount: e.target.value })} />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label small mb-0 text-success fw-semibold">Debit / Paid (৳)</label>
                <input type="number" step="0.01" min="0" className="form-control form-control-sm" placeholder="0" value={newRow.debitAmount} onChange={(e) => setNewRow({ ...newRow, debitAmount: e.target.value })} />
              </div>
              <div className="col-6 col-md-2 d-grid">
                <button type="submit" className="btn btn-sm btn-primary rounded-pill fw-semibold" disabled={savingNewRow}>
                  {savingNewRow ? 'Saving...' : '+ Add Entry'}
                </button>
              </div>
            </div>
          </form>

          {/* Clean 8-Column Ledger Table */}
          {ledgerLoading ? (
            <div className="text-center py-4 text-muted">Loading ledger transactions...</div>
          ) : (
            <div className="finance-sheet-wrapper border rounded" tabIndex={0} role="region" aria-label="Account ledger rows">
              <table className="table table-sm table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Memo / Vch</th>
                    <th>Description</th>
                    <th>Tags &amp; Site</th>
                    <th className="text-end">Credit (৳)</th>
                    <th className="text-end">Debit (৳)</th>
                    <th className="text-end">Balance (৳)</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedLedger.transactions.map((t) => (
                    editingTxId === t.id && editTxForm ? (
                      <tr key={t.id} className="table-warning">
                        <td><input type="date" className="form-control form-control-sm" value={editTxForm.entryDate} onChange={(e) => setEditTxForm({ ...editTxForm, entryDate: e.target.value })} /></td>
                        <td><input type="text" className="form-control form-control-sm" style={{ width: '90px' }} value={editTxForm.voucherNo} onChange={(e) => setEditTxForm({ ...editTxForm, voucherNo: e.target.value })} /></td>
                        <td><input type="text" className="form-control form-control-sm" style={{ minWidth: '170px' }} value={editTxForm.description} onChange={(e) => setEditTxForm({ ...editTxForm, description: e.target.value })} required /></td>
                        <td>
                          <div className="d-flex gap-1">
                            <select className="form-select form-select-sm" value={editTxForm.paymentMethod} onChange={(e) => setEditTxForm({ ...editTxForm, paymentMethod: e.target.value })}>
                              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                            </select>
                            <select className="form-select form-select-sm" value={editTxForm.periodMonth} onChange={(e) => setEditTxForm({ ...editTxForm, periodMonth: e.target.value })}>
                              <option value="">Month</option>
                              {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                            </select>
                          </div>
                        </td>
                        <td><input type="number" step="0.01" min="0" className="form-control form-control-sm text-end" style={{ width: '95px' }} value={editTxForm.creditAmount} onChange={(e) => setEditTxForm({ ...editTxForm, creditAmount: e.target.value })} /></td>
                        <td><input type="number" step="0.01" min="0" className="form-control form-control-sm text-end" style={{ width: '95px' }} value={editTxForm.debitAmount} onChange={(e) => setEditTxForm({ ...editTxForm, debitAmount: e.target.value })} /></td>
                        <td className="text-end text-muted small">—</td>
                        <td className="text-end text-nowrap">
                          <button type="button" className="btn btn-sm btn-success me-1" onClick={handleSaveInlineEdit} disabled={savingEditRow}>Save</button>
                          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setEditingTxId(null)}>Cancel</button>
                        </td>
                      </tr>
                    ) : (
                      <tr key={t.id}>
                        <td className="text-nowrap small">{String(t.entryDate).slice(0, 10)}</td>
                        <td className="font-monospace small">{t.voucherNo || '—'}</td>
                        <td className="small">{t.description}</td>
                        <td className="small">
                          <span className="badge bg-secondary bg-opacity-10 text-body me-1">{t.paymentMethod}</span>
                          {t.periodMonth && <span className="badge bg-info bg-opacity-10 text-info me-1">{t.periodMonth}</span>}
                          {t.unitQty && t.unitRate && <span className="text-muted me-1">{t.unitQty}×{Number(t.unitRate).toLocaleString()}</span>}
                          {t.buildingName && <span className="text-muted">{t.buildingName}</span>}
                        </td>
                        <td className="text-end fw-semibold text-primary text-nowrap">{t.creditAmount > 0 ? formatBdt(t.creditAmount) : '—'}</td>
                        <td className="text-end fw-semibold text-success text-nowrap">{t.debitAmount > 0 ? formatBdt(t.debitAmount) : '—'}</td>
                        <td className={`text-end fw-bold text-nowrap ${t.runningBalance < 0 ? 'text-success' : 'text-danger'}`}>{formatBdt(t.runningBalance)}</td>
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
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== 1. BUSINESS OWNER OVERVIEW ==================== */}
      {activeTab === 'master' && !selectedLedger && (
        <div className="d-flex flex-column gap-4">
          {/* 4 Headline KPI Cards */}
          <div className="row g-3">
            {headlineKpis.map((k) => (
              <div key={k.title} className="col-12 col-sm-6 col-xl-3">
                <button
                  type="button"
                  className="glass-card w-100 h-100 p-3 text-start border hover-lift"
                  onClick={() => switchTab(k.tab)}
                >
                  <div className="small text-muted fw-semibold mb-1">{k.title}</div>
                  <div className={`fs-4 fw-bold font-serif ${k.color}`}>{formatBdt(k.value)}</div>
                  <div className="small text-muted mt-2 pt-2 border-top">{k.sub}</div>
                </button>
              </div>
            ))}
          </div>

          {/* Pending Dues + Actionable Quick Pay */}
          <div className="glass-card p-3 p-md-4">
            <div className="mb-3">
              <h5 className="fw-bold font-serif mb-0">
                <i className="bi bi-calendar2-check me-2 text-primary" />Active Dues to Pay / Review
              </h5>
              <small className="text-muted">Click any name to open their full ledger, or pay directly.</small>
            </div>
            <div className="row g-3">
              {[
                { title: 'Contractors Payable', rows: (monthlyDue?.contractors || []).filter((r) => r.balance > 0), tab: 'Payable' },
                { title: 'Staff Salary Due / Adv', rows: (monthlyDue?.staff || []).filter((r) => r.balance !== 0), tab: 'Salary' },
                { title: 'Investor Profit Due', rows: (monthlyDue?.profitShares || []).filter((r) => r.balance > 0), tab: 'InvestmentProfit' },
              ].map((section) => (
                <div key={section.title} className="col-12 col-lg-4">
                  <div className="border rounded p-3 h-100">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h6 className="fw-bold mb-0">{section.title}</h6>
                      <button type="button" className="btn btn-sm btn-link p-0" onClick={() => switchTab(section.tab)}>View All →</button>
                    </div>
                    <div className="table-responsive" style={{ maxHeight: '260px' }}>
                      <table className="table table-sm align-middle mb-0">
                        <tbody>
                          {section.rows.length === 0 ? (
                            <tr><td className="text-muted small py-3 text-center">No pending balances.</td></tr>
                          ) : section.rows.map((r) => (
                            <tr key={r.id}>
                              <td className="small">
                                <button type="button" className="btn btn-link btn-sm p-0 text-start fw-semibold text-decoration-none" onClick={() => openLedgerSheet(r.id)}>
                                  {r.accountName}
                                </button>
                              </td>
                              <td className={`text-end small fw-bold text-nowrap ${r.balance < 0 ? 'text-success' : 'text-danger'}`}>
                                {formatBdt(r.balance)}
                              </td>
                              <td className="text-end">
                                <button
                                  type="button"
                                  className="btn btn-xs btn-outline-success rounded-pill"
                                  style={{ fontSize: '11px', padding: '1px 8px' }}
                                  onClick={() => openQuickVoucher(r, 'debit')}
                                >
                                  Pay
                                </button>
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

          {/* Site-Wise Construction Spending */}
          <div className="glass-card p-0 overflow-hidden">
            <div className="p-3 border-bottom fw-bold">
              <i className="bi bi-building me-2 text-primary" />Site-Wise Contractor Costing
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Project Site</th>
                    <th className="text-end">Bills Accrued</th>
                    <th className="text-end">Paid So Far</th>
                    <th className="text-end">Net Payable / Adv</th>
                    <th className="text-end">Site Salary</th>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 2. INDIVIDUAL BOOK REGISTER ==================== */}
      {activeTab !== 'master' && activeTab !== 'vouchers' && !selectedLedger && (
        <div className="glass-card p-0 overflow-hidden">
          <div className="p-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <h5 className="fw-bold mb-0">{activeMeta.label}</h5>
              <small className="text-muted">
                Total Credit: <strong>{formatBdt(registerTotals.credit)}</strong> · Total Paid/Dr: <strong>{formatBdt(registerTotals.debit)}</strong> · Net: <strong>{formatBdt(registerTotals.balance)}</strong>
              </small>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-3">
              {activeTab === 'Director' && (
                <div className="btn-group btn-group-sm" role="group" aria-label="Director Share Books">
                  <button
                    type="button"
                    className={`btn ${directorSubBook === 'DirectorCapital' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setDirectorSubBook('DirectorCapital')}
                  >
                    Share Capital
                  </button>
                  <button
                    type="button"
                    className={`btn ${directorSubBook === 'DirectorBonus' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setDirectorSubBook('DirectorBonus')}
                  >
                    Capital Bonus
                  </button>
                </div>
              )}

              <div className="form-check form-switch mb-0">
                <input className="form-check-input" type="checkbox" id="hideZeroSwitch" checked={hideZero} onChange={(e) => setHideZero(e.target.checked)} />
                <label className="form-check-label small" htmlFor="hideZeroSwitch">Hide Settled (৳0)</label>
              </div>
            </div>
          </div>

          <div className="finance-sheet-wrapper" tabIndex={0} role="region" aria-label={`${activeMeta.label} table`}>
            <table className="table table-hover align-middle mb-0 finance-register-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Party / Person</th>
                  <th>{activeMeta.workLabel} / Site</th>
                  <th className="text-end">{activeMeta.creditLabel}</th>
                  <th className="text-end">{activeMeta.debitLabel}</th>
                  <th className="text-end">Balance</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} className="text-center py-5 text-muted">Loading accounts...</td></tr>
                ) : accounts.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-5 text-muted">No accounts yet. Click &quot;+ New Party Account&quot; to add one.</td></tr>
                ) : (
                  accounts.map((acc) => {
                    const st = formatBalanceBadge(acc.category, acc.balance);
                    return (
                      <tr key={acc.id}>
                        <td className="font-monospace fw-semibold small text-nowrap">{acc.accountCode}</td>
                        <td>
                          <div className="fw-bold">{acc.accountName}</div>
                          {acc.phone && <div className="small text-muted">{acc.phone}</div>}
                        </td>
                        <td className="small">
                          <div>{acc.designationOrWork || '—'}</div>
                          <div className="text-muted" style={{ fontSize: '0.76rem' }}>{acc.buildingName || acc.company}</div>
                        </td>
                        <td className="text-end fw-semibold text-nowrap">{formatBdt(acc.totalCredit)}</td>
                        <td className="text-end fw-semibold text-nowrap">{formatBdt(acc.totalDebit)}</td>
                        <td className={`text-end fw-bold text-nowrap ${acc.balance < 0 ? 'text-success' : ''}`}>{formatBdt(acc.balance)}</td>
                        <td><span className={`badge ${st.cls}`}>{st.text}</span></td>
                        <td className="text-end">
                          <div className="d-inline-flex flex-wrap justify-content-end gap-1">
                            <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => openQuickVoucher(acc, 'credit')}>
                              {activeMeta.crBtn}
                            </button>
                            <button type="button" className="btn btn-sm btn-outline-success" onClick={() => openQuickVoucher(acc, 'debit')}>
                              {activeMeta.drBtn}
                            </button>
                            <button type="button" className="btn btn-sm btn-primary" onClick={() => openLedgerSheet(acc.id)}>
                              Ledger ({acc.transactionCount})
                            </button>
                            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => openEditAccountModal(acc)} title="Edit party info" aria-label={`Edit ${acc.accountName}`}>
                              <i className="bi bi-pencil" />
                            </button>
                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleDeleteAccount(acc)} title="Delete party" aria-label={`Delete ${acc.accountName}`}>
                              <i className="bi bi-trash" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 3. ALL VOUCHERS JOURNAL ==================== */}
      {activeTab === 'vouchers' && !selectedLedger && (
        <div className="glass-card p-0 overflow-hidden">
          <div className="p-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
            <h5 className="fw-bold mb-0">Voucher Journal ({vouchers.length})</h5>
            <div className="d-flex flex-wrap gap-2">
              <select className="form-select form-select-sm" style={{ width: 'auto' }} value={voucherKindFilter} onChange={(e) => setVoucherKindFilter(e.target.value)} aria-label="Filter kind">
                <option value="">All Kinds</option>
                {ENTRY_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
              <select className="form-select form-select-sm" style={{ width: 'auto' }} value={voucherMonthFilter} onChange={(e) => setVoucherMonthFilter(e.target.value)} aria-label="Filter month">
                <option value="">All Months</option>
                {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>

          <div className="finance-sheet-wrapper" tabIndex={0} role="region" aria-label="Voucher journal">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Memo / Vch</th>
                  <th>Party</th>
                  <th>Book</th>
                  <th>Description</th>
                  <th className="text-end">Credit (৳)</th>
                  <th className="text-end">Debit (৳)</th>
                  <th className="text-end">Ledger</th>
                </tr>
              </thead>
              <tbody>
                {vouchers.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-5 text-muted">No voucher entries match your filter.</td></tr>
                ) : vouchers.map((v) => (
                  <tr key={v.id}>
                    <td className="text-nowrap small">{String(v.entryDate).slice(0, 10)}</td>
                    <td className="font-monospace small">{v.voucherNo || '—'}</td>
                    <td className="small fw-semibold">{v.accountName}</td>
                    <td className="small text-muted">{v.category}</td>
                    <td className="small">{v.description}</td>
                    <td className="text-end fw-semibold text-primary text-nowrap">{v.creditAmount > 0 ? formatBdt(v.creditAmount) : '—'}</td>
                    <td className="text-end fw-semibold text-success text-nowrap">{v.debitAmount > 0 ? formatBdt(v.debitAmount) : '—'}</td>
                    <td className="text-end">
                      <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => openLedgerSheet(v.accountId)}>Open</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Account Create/Edit Modal */}
      {showAccountModal && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(10, 14, 24, 0.72)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <form
              className="modal-content glass-card"
              style={{ backgroundColor: 'var(--bg-body)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' }}
              onSubmit={handleSaveAccount}
            >
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">{accountForm.id ? 'Edit Party Account' : 'New Party Account'}</h5>
                <button type="button" className="btn-close" onClick={() => setShowAccountModal(false)} aria-label="Close" />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-4">
                    <label className="form-label fw-semibold">Code</label>
                    <input type="text" className="form-control" placeholder="Auto if blank" value={accountForm.accountCode} onChange={(e) => setAccountForm({ ...accountForm, accountCode: e.target.value })} />
                  </div>
                  <div className="col-8">
                    <label className="form-label fw-semibold">Party / Person Name *</label>
                    <input type="text" className="form-control" required value={accountForm.accountName} onChange={(e) => setAccountForm({ ...accountForm, accountName: e.target.value })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Book Category</label>
                    <select className="form-select" value={accountForm.category} onChange={(e) => setAccountForm({ ...accountForm, category: e.target.value })}>
                      {Object.entries(CATEGORY_META).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Company</label>
                    <select className="form-select" value={accountForm.company} onChange={(e) => setAccountForm({ ...accountForm, company: e.target.value })}>
                      <option value="Recent Living Ltd">Recent Living Ltd</option>
                      <option value="Recent Properties Ltd">Recent Properties Ltd</option>
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Linked Site</label>
                    <select className="form-select" value={accountForm.buildingId} onChange={(e) => setAccountForm({ ...accountForm, buildingId: e.target.value })}>
                      <option value="">General / Head Office</option>
                      {buildings.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Work / Designation</label>
                    <input type="text" className="form-control" value={accountForm.designationOrWork} onChange={(e) => setAccountForm({ ...accountForm, designationOrWork: e.target.value })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Phone</label>
                    <input type="text" className="form-control" value={accountForm.phone} onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Fiscal Year</label>
                    <input type="text" className="form-control" value={accountForm.fiscalPeriod} onChange={(e) => setAccountForm({ ...accountForm, fiscalPeriod: e.target.value })} />
                  </div>
                  {!accountForm.id && (
                    <>
                      <div className="col-6">
                        <label className="form-label fw-semibold">Opening Credit (৳)</label>
                        <input type="number" step="0.01" min="0" className="form-control" value={accountForm.openingCredit} onChange={(e) => setAccountForm({ ...accountForm, openingCredit: e.target.value })} />
                      </div>
                      <div className="col-6">
                        <label className="form-label fw-semibold">Opening Paid/Dr (৳)</label>
                        <input type="number" step="0.01" min="0" className="form-control" value={accountForm.openingDebit} onChange={(e) => setAccountForm({ ...accountForm, openingDebit: e.target.value })} />
                      </div>
                    </>
                  )}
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

      {/* Quick Voucher Modal */}
      {showVoucherModal && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(10, 14, 24, 0.72)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <form
              className="modal-content glass-card"
              style={{ backgroundColor: 'var(--bg-body)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' }}
              onSubmit={handleSaveVoucherModal}
            >
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">Record Voucher</h5>
                <button type="button" className="btn-close" onClick={() => setShowVoucherModal(false)} aria-label="Close" />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-6">
                    <label className="form-label fw-semibold">Date</label>
                    <input type="date" className="form-control" value={voucherForm.entryDate} onChange={(e) => setVoucherForm({ ...voucherForm, entryDate: e.target.value })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Memo / Voucher #</label>
                    <input type="text" className="form-control" value={voucherForm.voucherNo} onChange={(e) => setVoucherForm({ ...voucherForm, voucherNo: e.target.value })} />
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-semibold">Particulars / Description *</label>
                    <input type="text" className="form-control" required value={voucherForm.description} onChange={(e) => setVoucherForm({ ...voucherForm, description: e.target.value })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Payment Method</label>
                    <select className="form-select" value={voucherForm.paymentMethod} onChange={(e) => setVoucherForm({ ...voucherForm, paymentMethod: e.target.value })}>
                      {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Month (Optional)</label>
                    <select className="form-select" value={voucherForm.periodMonth} onChange={(e) => setVoucherForm({ ...voucherForm, periodMonth: e.target.value })}>
                      <option value="">None</option>
                      {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Qty (Optional)</label>
                    <input type="number" step="0.01" min="0" className="form-control" value={voucherForm.unitQty} onChange={(e) => setVoucherForm((p) => applyQtyRate(p, 'unitQty', e.target.value))} />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Rate (৳, Optional)</label>
                    <input type="number" step="0.01" min="0" className="form-control" value={voucherForm.unitRate} onChange={(e) => setVoucherForm((p) => applyQtyRate(p, 'unitRate', e.target.value))} />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Credit / Bill (৳)</label>
                    <input type="number" step="0.01" min="0" className="form-control" value={voucherForm.creditAmount} onChange={(e) => setVoucherForm({ ...voucherForm, creditAmount: e.target.value })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Debit / Cash Paid (৳)</label>
                    <input type="number" step="0.01" min="0" className="form-control" value={voucherForm.debitAmount} onChange={(e) => setVoucherForm({ ...voucherForm, debitAmount: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer border-top">
                <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setShowVoucherModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary rounded-pill px-4 fw-semibold" disabled={savingVoucher}>
                  {savingVoucher ? 'Saving...' : 'Save Voucher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
