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

const WORKBOOKS = [
  { id: 'Payable', fileName: 'Payable_Payment_2024-2025.xlsx', shortLabel: 'Payables', sheetTitle: 'Payable Account (Contractor & Supplier Bills)', defaultCompany: 'Recent Living Ltd', defaultFiscal: '01.06.2024 - 14.09.2025 FY', category: 'Payable' },
  { id: 'Investment', fileName: 'Investment_2024-2025.xlsx', shortLabel: 'Investment', sheetTitle: 'Investment Principal Account', defaultCompany: 'Recent Living Ltd', defaultFiscal: '01.06.2024 - 30.06.2025 FY', category: 'Investment' },
  { id: 'InvestmentProfit', fileName: 'Investment_Profit_2024-2025.xlsx', shortLabel: 'Inv. Profit', sheetTitle: 'Profit of Investment Account', defaultCompany: 'Recent Living Ltd', defaultFiscal: '01.06.2024 - 30.06.2025 FY', category: 'InvestmentProfit' },
  { id: 'DirectorCapital', fileName: 'Share_Capital_2019-2020.xlsx', shortLabel: 'Share Capital', sheetTitle: 'Director Share Capital Account', defaultCompany: 'Recent Properties Ltd', defaultFiscal: '01-07-2019 to 30-06-2020 FY', category: 'DirectorCapital' },
  { id: 'DirectorBonus', fileName: 'Share_Capital_Bonus_2019-2020.xlsx', shortLabel: 'Capital Bonus', sheetTitle: 'Director Share Capital Bonus Account', defaultCompany: 'Recent Properties Ltd', defaultFiscal: '01-07-2019 to 30-06-2020 FY', category: 'DirectorBonus' },
  { id: 'Salary', fileName: 'Salary_&_Allowances_2026-2027.xlsx', shortLabel: 'Salary & Allowances', sheetTitle: 'Salary & Allowances Account', defaultCompany: 'Recent Living Ltd', defaultFiscal: '2026-2027 Financial Year', category: 'Salary' },
  { id: 'Receivable', fileName: 'Client_Receivables.xlsx', shortLabel: 'Receivables', sheetTitle: 'Client Flat Receivables Account', defaultCompany: 'Recent Living Ltd', defaultFiscal: '2025-2026 Financial Year', category: 'Receivable' },
  { id: 'master', fileName: 'All_Books_Master.xlsx', shortLabel: 'Master Overview', sheetTitle: 'Group Balance Sheet & Cross-Book Journal', defaultCompany: 'Recent Group', defaultFiscal: 'Cumulative All Years', category: '' },
];

const CATEGORY_META = {
  Payable: {
    label: 'Payables (Contractors)',
    creditLabel: 'Payable / Bill (Cr)',
    debitLabel: 'Paid / Cash (Dr)',
    workLabel: 'Work / Supply',
    presets: [
      { label: '+ Memo Bill', description: 'Brick / Material Supply Memo #', entryKind: 'Bill', paymentMethod: 'Journal / Bill', side: 'cr' },
      { label: '- Cash Paid', description: 'Cash Account Payment', entryKind: 'Cash', paymentMethod: 'Cash', side: 'dr' },
      { label: '- Bank / Cheque', description: 'Bank Transfer Payment', entryKind: 'Cash', paymentMethod: 'Bank Transfer', side: 'dr' },
      { label: 'Opening Bal', description: 'Brought forward opening balance', entryKind: 'Opening', paymentMethod: 'Adjustment', side: 'cr' },
    ],
  },
  Investment: {
    label: 'Investments (Principal)',
    creditLabel: 'Invested (Cr)',
    debitLabel: 'Withdrawn (Dr)',
    workLabel: 'Portfolio',
    presets: [
      { label: '+ Investment Deposit', description: 'Investor Principal Deposit', entryKind: 'Investment', paymentMethod: 'Bank Transfer', side: 'cr' },
      { label: '- Withdrawal', description: 'Principal Withdrawal / Settlement', entryKind: 'Withdrawal', paymentMethod: 'Cash', side: 'dr' },
    ],
  },
  InvestmentProfit: {
    label: 'Investment Profit',
    creditLabel: 'Profit Accrued (Cr)',
    debitLabel: 'Cash Paid (Dr)',
    workLabel: 'Basis',
    presets: [
      { label: '+ March Profit', description: 'Monthly Investment Profit - March', periodMonth: 'March', entryKind: 'Profit', paymentMethod: 'Journal / Bill', side: 'cr' },
      { label: '+ April Profit', description: 'Monthly Investment Profit - April', periodMonth: 'April', entryKind: 'Profit', paymentMethod: 'Journal / Bill', side: 'cr' },
      { label: '- Cash Profit Paid', description: 'Cash Account Payment', entryKind: 'Cash', paymentMethod: 'Cash', side: 'dr' },
    ],
  },
  DirectorCapital: {
    label: 'Director Share Capital',
    creditLabel: 'Capital Paid-in (Cr)',
    debitLabel: 'Returned (Dr)',
    workLabel: 'Director Role',
    presets: [
      { label: '+ Paid-in Capital', description: 'Paid-in Share Capital (Cash)', entryKind: 'Capital', paymentMethod: 'Cash', side: 'cr' },
    ],
  },
  DirectorBonus: {
    label: 'Director Capital Bonus',
    creditLabel: 'Bonus Declared (Cr)',
    debitLabel: 'Bonus Paid (Dr)',
    workLabel: 'Director Role',
    presets: [
      { label: '+ Bonus Declared', description: 'Director Share Capital Bonus', entryKind: 'Bonus', paymentMethod: 'Journal / Bill', side: 'cr' },
      { label: '- Bonus Cash Paid', description: 'Cash Account Payment', entryKind: 'Cash', paymentMethod: 'Cash', side: 'dr' },
    ],
  },
  Salary: {
    label: 'Salary & Allowances',
    creditLabel: 'Salary Due (Cr)',
    debitLabel: 'Cash / Adv (Dr)',
    workLabel: 'Designation',
    presets: [
      { label: '+ Monthly Salary', description: 'Monthly Salary Accrued', periodMonth: MONTHS[new Date().getMonth()], entryKind: 'Salary', paymentMethod: 'Journal / Bill', side: 'cr' },
      { label: '- Cash Salary Paid', description: 'Cash Account Payment', entryKind: 'Cash', paymentMethod: 'Cash', side: 'dr' },
      { label: '- Advance (Ogriim)', description: 'Advance Payment (Cash)', entryKind: 'Advance', paymentMethod: 'Cash', side: 'dr' },
    ],
  },
  Receivable: {
    label: 'Client Receivables',
    creditLabel: 'Installment Billed (Cr)',
    debitLabel: 'Collected (Dr)',
    workLabel: 'Flat / Unit',
    presets: [
      { label: '+ Installment Due', description: 'Client Installment Billed', entryKind: 'Receivable', paymentMethod: 'Journal / Bill', side: 'cr' },
      { label: '- Payment Received', description: 'Client Collection Received', entryKind: 'Collection', paymentMethod: 'Bank Transfer', side: 'dr' },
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
  return num < 0 ? `-${formatted}` : formatted;
}

function formatBdtCurrency(amount) {
  const num = Number(amount || 0);
  return num < 0 ? `-৳${formatBdt(Math.abs(num))}` : `৳${formatBdt(num)}`;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function applyQtyRateChange(prev, field, value) {
  const next = { ...prev, [field]: value };
  const q = Number(field === 'unitQty' ? value : prev.unitQty || 0);
  const r = Number(field === 'unitRate' ? value : prev.unitRate || 0);
  if (q > 0 && r > 0) {
    next.creditAmount = String(Math.round(q * r * 100) / 100);
  }
  return next;
}

function excelColLetters(count) {
  return Array.from({ length: count }, (_, i) => String.fromCharCode(65 + i));
}

/**
 * Microsoft Excel-faithful Finance & Accounting Workbook Console.
 * Provides authentic workbook ribbon switching, formula bar, grid coordinates,
 * bottom sheet tabs (Summary, 01..N individual party sheets, Monthly Pending),
 * inline cell editing, and Monthly/Yearly/All PDF & CSV exports.
 */
export default function FinancePanel({ buildings = [], showToast }) {
  const [activeWorkbookId, setActiveWorkbookId] = useState('Payable');
  // activeSheetView: 'summary' | 'pending' | 'vouchers' | number (accountId)
  const [activeSheetView, setActiveSheetView] = useState('summary');
  const [selectedCellInfo, setSelectedCellInfo] = useState({ ref: 'Summary!E', formula: '=SUM(Credit)-SUM(Debit)' });

  const [filterCompany, setFilterCompany] = useState('');
  const [filterBuildingId, setFilterBuildingId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [hideZero, setHideZero] = useState(false);

  const [summary, setSummary] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [monthlyDue, setMonthlyDue] = useState(null);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Selected individual party sheet
  const [selectedLedger, setSelectedLedger] = useState(null);
  const [sheetHeaderForm, setSheetHeaderForm] = useState(null);
  const [savingHeader, setSavingHeader] = useState(false);
  const [ledgerLoading, setLedgerLoading] = useState(false);

  // Inline bottom spreadsheet row entry
  const [newRow, setNewRow] = useState(createEmptyRow('Payable'));
  const [savingNewRow, setSavingNewRow] = useState(false);
  const newDescRef = useRef(null);

  // Inline row edit inside spreadsheet
  const [editingTxId, setEditingTxId] = useState(null);
  const [editTxForm, setEditTxForm] = useState(null);
  const [savingEditRow, setSavingEditRow] = useState(false);

  // Modals (+ New Party Sheet / Quick Entry from Summary Row)
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountForm, setAccountForm] = useState(createDefaultAccountForm('Payable'));

  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [savingVoucher, setSavingVoucher] = useState(false);
  const [voucherForm, setVoucherForm] = useState(createDefaultVoucherForm(''));

  const wbTabRefs = useRef({});
  const sheetTabRefs = useRef({});

  const activeWorkbook = useMemo(
    () => WORKBOOKS.find((w) => w.id === activeWorkbookId) || WORKBOOKS[0],
    [activeWorkbookId]
  );

  const activeCategory = activeWorkbook.category;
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
    return {
      id: null,
      accountId: accountId ? String(accountId) : '',
      buildingId: '',
      entryDate: todayIso(),
      voucherNo: '',
      description: '',
      paymentMethod: mode === 'debit' ? 'Cash' : 'Journal / Bill',
      entryKind: mode === 'debit' ? 'Cash' : 'Bill',
      periodMonth: '',
      unitQty: '',
      unitRate: '',
      creditAmount: '',
      debitAmount: '',
      notes: '',
    };
  }

  function createEmptyRow(cat = 'Payable') {
    return {
      entryDate: todayIso(),
      voucherNo: '',
      description: '',
      paymentMethod: 'Cash',
      entryKind: cat === 'Investment' ? 'Investment' : cat === 'Salary' ? 'Salary' : cat === 'InvestmentProfit' ? 'Profit' : 'Bill',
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
          search: searchTerm,
          limit: 500,
        }),
      ]);
      setSummary(sumData);
      setAccounts(accData || []);
      setMonthlyDue(dueData);
      setVouchers(txData || []);
    } catch (err) {
      showToast?.(err.message || 'Failed to load Excel workbook data.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [activeCategory, filterCompany, filterBuildingId, searchTerm, hideZero, showToast]);

  useEffect(() => {
    loadFinanceData();
  }, [loadFinanceData]);

  const openPartySheet = async (accountId) => {
    setActiveSheetView(accountId);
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
      setSelectedCellInfo({
        ref: `'${a.accountCode}'!E${(data.transactions?.length || 0) + 7}`,
        formula: `=SUM(Credit)-SUM(Debit) => ${formatBdtCurrency(a.balance)} (${a.accountName})`,
      });
      sheetTabRefs.current[accountId]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } catch (err) {
      showToast?.(err.message || 'Failed to open Excel sheet.', 'danger');
    } finally {
      setLedgerLoading(false);
    }
  };

  const switchWorkbook = (wbId) => {
    setActiveWorkbookId(wbId);
    setActiveSheetView('summary');
    setSelectedLedger(null);
    setEditingTxId(null);
    const wb = WORKBOOKS.find((w) => w.id === wbId);
    setSelectedCellInfo({
      ref: 'Summary!E',
      formula: `=${wb?.fileName || 'Workbook'}!TotalBalance`,
    });
    wbTabRefs.current[wbId]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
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
      showToast?.('Sheet header saved.');
      await Promise.all([loadFinanceData(), openPartySheet(sheetHeaderForm.id)]);
    } catch (err) {
      showToast?.(err.message || 'Failed to save sheet header.', 'danger');
    } finally {
      setSavingHeader(false);
    }
  };

  const applyPresetToNewRow = (preset) => {
    setNewRow((prev) => ({
      ...prev,
      description: preset.description,
      entryKind: preset.entryKind,
      paymentMethod: preset.paymentMethod,
      periodMonth: preset.periodMonth || prev.periodMonth,
      creditAmount: preset.side === 'cr' ? prev.creditAmount : '',
      debitAmount: preset.side === 'dr' ? prev.debitAmount : '',
    }));
    newDescRef.current?.focus();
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
      showToast?.('Added new row to Excel sheet.');
      await Promise.all([loadFinanceData(), openPartySheet(acc.id)]);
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
      showToast?.('Cell row saved.');
      setEditingTxId(null);
      setEditTxForm(null);
      await loadFinanceData();
      if (selectedLedger?.account?.id === Number(editTxForm.accountId)) {
        await openPartySheet(selectedLedger.account.id);
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to save edited row.', 'danger');
    } finally {
      setSavingEditRow(false);
    }
  };

  const handleDeleteVoucher = async (tx) => {
    if (!window.confirm(`Delete row "${tx.description}" (${tx.voucherNo || 'No memo'})?`)) return;
    try {
      await api.deleteFinanceTransaction(tx.id);
      showToast?.('Row deleted.');
      await loadFinanceData();
      if (selectedLedger?.account?.id === tx.accountId) {
        await openPartySheet(tx.accountId);
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to delete row.', 'danger');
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
        showToast?.('Sheet account updated.');
      } else {
        await api.createFinanceAccount(payload);
        showToast?.('New Excel sheet created.');
      }
      setShowAccountModal(false);
      await loadFinanceData();
    } catch (err) {
      showToast?.(err.message || 'Failed to save sheet account.', 'danger');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleDeleteAccount = async (acc) => {
    if (!window.confirm(`Delete sheet "${acc.accountCode} - ${acc.accountName}" and all ${acc.transactionCount} rows?`)) return;
    try {
      await api.deleteFinanceAccount(acc.id);
      showToast?.('Sheet deleted.');
      if (selectedLedger?.account?.id === acc.id) {
        setSelectedLedger(null);
        setActiveSheetView('summary');
      }
      await loadFinanceData();
    } catch (err) {
      showToast?.(err.message || 'Failed to delete sheet.', 'danger');
    }
  };

  const openQuickVoucher = (acc, mode) => {
    const f = createDefaultVoucherForm(acc?.id, acc?.category || 'Payable', mode);
    f.buildingId = acc?.buildingId ? String(acc.buildingId) : '';
    if (acc?.category === 'Payable' && mode === 'debit') {
      f.description = 'Cash Account Payment';
      f.entryKind = 'Cash';
    } else if (acc?.category === 'Investment') {
      f.description = mode === 'credit' ? 'Investor Principal Deposit' : 'Principal Withdrawal';
      f.entryKind = mode === 'credit' ? 'Investment' : 'Withdrawal';
    } else if (acc?.category === 'Salary') {
      const m = MONTHS[new Date().getMonth()];
      f.description = mode === 'credit' ? `Monthly Salary Accrued - ${m}` : 'Cash Account Payment';
      f.periodMonth = mode === 'credit' ? m : '';
      f.entryKind = mode === 'credit' ? 'Salary' : 'Cash';
    } else if (acc?.category === 'InvestmentProfit') {
      const m = MONTHS[new Date().getMonth()];
      f.description = mode === 'credit' ? `Monthly Profit - ${m}` : 'Cash Account Payment';
      f.periodMonth = mode === 'credit' ? m : '';
      f.entryKind = mode === 'credit' ? 'Profit' : 'Cash';
    } else if (acc?.category === 'DirectorBonus') {
      f.description = mode === 'credit' ? 'Director Share Capital Bonus' : 'Cash Account Payment';
      f.entryKind = mode === 'credit' ? 'Bonus' : 'Cash';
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
      showToast?.('Entry recorded.');
      setShowVoucherModal(false);
      await loadFinanceData();
      if (selectedLedger?.account?.id === Number(voucherForm.accountId)) {
        await openPartySheet(selectedLedger.account.id);
      }
    } catch (err) {
      showToast?.(err.message || 'Failed to save entry.', 'danger');
    } finally {
      setSavingVoucher(false);
    }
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

  const downloadCsv = async (accountId = null) => {
    try {
      const url = api.getFinanceReportCsvUrl({
        accountId: accountId || undefined,
        company: filterCompany || undefined,
        category: !accountId ? (activeCategory || undefined) : undefined,
        buildingId: filterBuildingId || undefined,
      });
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) throw new Error('CSV export failed');
      const blob = await res.blob();
      const obj = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = obj;
      a.download = accountId ? `sheet-${accountId}.csv` : activeWorkbook.fileName.replace('.xlsx', '.csv');
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(obj);
      showToast?.('Exported Excel CSV.');
    } catch (err) {
      showToast?.(err.message || 'Export failed.', 'danger');
    }
  };

  const showMonthSidebar =
    (activeCategory === 'Salary' || activeCategory === 'InvestmentProfit') && activeSheetView !== 'vouchers';

  // Ensure clicking a workbook clears any stray voucher subview except summary/pending/vouchers/id
  return (
    <div className="fade-in-up">
      {/* 1. Monthly / Yearly / All Export Bar */}
      <div className="mb-3">
        <PdfExportBar
          label={activeWorkbook.fileName}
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
              accountId: typeof activeSheetView === 'number' ? activeSheetView : undefined,
            })
          }
          notify={showToast}
        />
      </div>

      {/* 2. Authentic Excel Workbook Window */}
      <div className="excel-workbook-shell">
        {/* Green Excel Titlebar + Workbook Selector Pills */}
        <div className="excel-titlebar">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-file-earmark-excel-fill fs-5" />
              <span className="fw-bold">{activeWorkbook.fileName}</span>
              <span className="badge bg-white bg-opacity-25 text-white fw-normal">
                {accounts.length} sheets
              </span>
            </div>
            <div className="small opacity-75">
              Recent Living Ltd &amp; Recent Properties Ltd • Live Neon Ledger
            </div>
          </div>

          <div
            className="excel-wb-switcher"
            role="tablist"
            aria-label="Company Excel Workbooks"
          >
            {WORKBOOKS.map((wb) => {
              const selected = activeWorkbookId === wb.id;
              return (
                <button
                  key={wb.id}
                  ref={(el) => { wbTabRefs.current[wb.id] = el; }}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className="excel-wb-pill"
                  onClick={() => switchWorkbook(wb.id)}
                >
                  <i className="bi bi-table me-1" />
                  {wb.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Ribbon Filter & Actions Bar */}
        <div className="excel-toolbar">
          <div className="row g-2 align-items-center">
            <div className="col-6 col-md-2">
              <select
                className="form-select form-select-sm excel-cell-input"
                value={filterCompany}
                onChange={(e) => setFilterCompany(e.target.value)}
                aria-label="Filter company"
              >
                <option value="">All Companies</option>
                <option value="Recent Living Ltd">Recent Living Ltd</option>
                <option value="Recent Properties Ltd">Recent Properties Ltd</option>
              </select>
            </div>
            <div className="col-6 col-md-2">
              <select
                className="form-select form-select-sm excel-cell-input"
                value={filterBuildingId}
                onChange={(e) => setFilterBuildingId(e.target.value)}
                aria-label="Filter building"
              >
                <option value="">All Sites</option>
                {buildings.map((b) => (
                  <option key={b.id} value={String(b.id)}>{b.name}</option>
                ))}
              </select>
            </div>
            <div className="col-12 col-md-3">
              <input
                type="search"
                className="form-control form-control-sm excel-cell-input"
                placeholder="Find name, code, memo #..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search workbook"
              />
            </div>
            <div className="col-6 col-md-2">
              <div className="form-check form-switch mb-0">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="excelHideZero"
                  checked={hideZero}
                  onChange={(e) => setHideZero(e.target.checked)}
                />
                <label className="form-check-label small" htmlFor="excelHideZero">Hide ৳0</label>
              </div>
            </div>
            <div className="col-6 col-md-3 d-flex justify-content-md-end gap-1">
              <button
                type="button"
                className="btn btn-sm btn-success fw-semibold"
                style={{ backgroundColor: '#217346', borderColor: '#185c37' }}
                onClick={openCreateAccountModal}
              >
                <i className="bi bi-plus-square me-1" />New Sheet
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-success"
                onClick={() => downloadCsv(typeof activeSheetView === 'number' ? activeSheetView : null)}
                title="Download current view as Excel CSV"
              >
                <i className="bi bi-download me-1" />CSV
              </button>
            </div>
          </div>
        </div>

        {/* Excel Name Box + fx Formula Bar */}
        <div className="excel-formula-bar">
          <div className="excel-name-box">{selectedCellInfo.ref}</div>
          <div className="excel-fx-badge">fx</div>
          <div className="text-truncate font-monospace small">{selectedCellInfo.formula}</div>
        </div>

        {/* Main Spreadsheet Canvas (+ optional Right K/M Month Helper Column matching Excel) */}
        <div className="d-flex flex-column flex-xl-row">
          <div className="flex-grow-1 excel-grid-scroll" tabIndex={0} role="region" aria-label="Excel ledger grid">

            {/* VIEW A: MASTER OVERVIEW ACROSS ALL 6 WORKBOOKS */}
            {activeWorkbookId === 'master' && activeSheetView === 'summary' && (
              <table className="excel-table">
                <thead>
                  <tr className="excel-col-letters">
                    <th></th>
                    {excelColLetters(6).map((l) => <th key={l}>{l}</th>)}
                  </tr>
                  <tr className="excel-col-titles">
                    <th className="excel-row-num">#</th>
                    <th>Workbook (.xlsx)</th>
                    <th className="text-end">Sheets</th>
                    <th className="text-end">Total Credit (৳)</th>
                    <th className="text-end">Total Debit (৳)</th>
                    <th className="text-end">Closing Net (৳)</th>
                    <th className="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="excel-sheet-banner">
                    <td className="excel-row-num">1</td>
                    <td colSpan={6} className="fw-bold fs-6">RECENT LIVING LTD &amp; RECENT PROPERTIES LTD</td>
                  </tr>
                  <tr className="excel-sheet-banner">
                    <td className="excel-row-num">2</td>
                    <td colSpan={6} className="small text-muted">Group Master Balance Sheet — All 6 Excel Workbooks + Receivables</td>
                  </tr>
                  {WORKBOOKS.filter((w) => w.category).map((w, idx) => {
                    const c = categoryTotals[w.category] || { accountCount: 0, totalCredit: 0, totalDebit: 0, netBalance: 0 };
                    return (
                      <tr
                        key={w.id}
                        onClick={() => setSelectedCellInfo({
                          ref: `Master!F${idx + 4}`,
                          formula: `='${w.fileName}'!NetBalance => ${formatBdtCurrency(c.netBalance)}`,
                        })}
                      >
                        <td className="excel-row-num">{idx + 4}</td>
                        <td className="fw-semibold">
                          <i className="bi bi-file-earmark-excel text-success me-2" />
                          {w.fileName}
                        </td>
                        <td className="text-end">{c.accountCount}</td>
                        <td className="text-end font-monospace">{formatBdt(c.totalCredit)}</td>
                        <td className="text-end font-monospace">{formatBdt(c.totalDebit)}</td>
                        <td className={`text-end font-monospace fw-bold ${c.netBalance < 0 ? 'text-success' : 'text-danger'}`}>
                          {formatBdt(c.netBalance)}
                        </td>
                        <td className="text-center">
                          <button type="button" className="btn btn-sm btn-outline-success py-0 px-2" onClick={() => switchWorkbook(w.id)}>
                            Open Book
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="excel-sheet-banner">
                    <td className="excel-row-num">12</td>
                    <td colSpan={6} className="fw-bold text-start ps-3" style={{ backgroundColor: 'var(--excel-chrome-bg)' }}>
                      Project Site Costing Breakdown
                    </td>
                  </tr>
                  {(summary?.projectBreakdown || []).map((p, i) => (
                    <tr key={p.buildingId}>
                      <td className="excel-row-num">{i + 13}</td>
                      <td className="fw-semibold">{p.buildingName}</td>
                      <td className="text-end">{p.voucherCount} rows</td>
                      <td className="text-end font-monospace">{formatBdt(p.payableBilled)}</td>
                      <td className="text-end font-monospace">{formatBdt(p.payablePaid)}</td>
                      <td className="text-end font-monospace fw-bold">{formatBdt(p.payableNet)}</td>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-sm btn-link p-0 text-decoration-none"
                          onClick={() => {
                            setFilterBuildingId(String(p.buildingId));
                            switchWorkbook('Payable');
                          }}
                        >
                          Filter Site
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* VIEW A2: CROSS-BOOK ALL VOUCHERS SHEET (Inside Master Workbook) */}
            {activeWorkbookId === 'master' && activeSheetView === 'vouchers' && (
              <table className="excel-table">
                <thead>
                  <tr className="excel-col-letters">
                    <th></th>
                    {excelColLetters(9).map((l) => <th key={l}>{l}</th>)}
                  </tr>
                  <tr className="excel-col-titles">
                    <th className="excel-row-num">#</th>
                    <th>Date</th>
                    <th>Memo / Vch</th>
                    <th>Party / Account</th>
                    <th>Book</th>
                    <th>Description</th>
                    <th>Kind / Month</th>
                    <th className="text-end">Credit (৳)</th>
                    <th className="text-end">Debit (৳)</th>
                    <th className="text-center">Open</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="excel-sheet-banner">
                    <td className="excel-row-num">1</td>
                    <td colSpan={9} className="fw-bold fs-6">ALL BOOKS VOUCHER JOURNAL (Latest {vouchers.length} Rows)</td>
                  </tr>
                  {vouchers.map((v, i) => (
                    <tr key={v.id}>
                      <td className="excel-row-num">{i + 3}</td>
                      <td className="text-nowrap font-monospace small">{String(v.entryDate).slice(0, 10)}</td>
                      <td className="font-monospace small">{v.voucherNo || '—'}</td>
                      <td className="small fw-semibold">{v.accountCode}. {v.accountName}</td>
                      <td className="small text-muted">{v.category}</td>
                      <td className="small">{v.description}</td>
                      <td className="small">{v.entryKind || '—'}{v.periodMonth ? ` (${v.periodMonth})` : ''}</td>
                      <td className="text-end font-monospace">{v.creditAmount > 0 ? formatBdt(v.creditAmount) : ''}</td>
                      <td className="text-end font-monospace">{v.debitAmount > 0 ? formatBdt(v.debitAmount) : ''}</td>
                      <td className="text-center">
                        <button type="button" className="btn btn-sm btn-outline-success py-0 px-2" onClick={() => openPartySheet(v.accountId)}>
                          Sheet
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* VIEW B: MONTHLY PENDING SHEET (Payable Workbook's Sheet1) */}
            {activeSheetView === 'pending' && (
              <table className="excel-table">
                <thead>
                  <tr className="excel-col-letters">
                    <th></th>
                    {excelColLetters(5).map((l) => <th key={l}>{l}</th>)}
                  </tr>
                  <tr className="excel-col-titles">
                    <th className="excel-row-num">#</th>
                    <th>Section / Sl</th>
                    <th>Party / Person Name</th>
                    <th>Designation / Work</th>
                    <th className="text-end">Total Due / Balance (৳)</th>
                    <th className="text-center">Open Sheet</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="excel-sheet-banner">
                    <td className="excel-row-num">1</td>
                    <td colSpan={5} className="fw-bold fs-6">MONTHLY PENDING PAYMENT REQUIREMENT (Workbook Sheet1)</td>
                  </tr>
                  {[
                    { title: 'Contractors & Suppliers (Payable)', rows: (monthlyDue?.contractors || []).filter((r) => r.balance !== 0) },
                    { title: 'Staff Salary Due / Advance', rows: (monthlyDue?.staff || []).filter((r) => r.balance !== 0) },
                    { title: 'Investment Profit Due', rows: (monthlyDue?.profitShares || []).filter((r) => r.balance !== 0) },
                  ].map((sec, sIdx) => (
                    <React.Fragment key={sec.title}>
                      <tr>
                        <td className="excel-row-num">S{sIdx + 1}</td>
                        <td colSpan={5} className="fw-bold" style={{ backgroundColor: 'var(--excel-chrome-bg)' }}>{sec.title}</td>
                      </tr>
                      {sec.rows.map((r, idx) => (
                        <tr key={r.id}>
                          <td className="excel-row-num">{idx + 1}</td>
                          <td className="font-monospace">{r.accountCode}</td>
                          <td className="fw-semibold">{r.accountName}</td>
                          <td className="small text-muted">{r.designationOrWork || '—'}</td>
                          <td className={`text-end font-monospace fw-bold ${r.balance < 0 ? 'text-success' : 'text-danger'}`}>
                            {formatBdt(r.balance)}
                          </td>
                          <td className="text-center">
                            <button type="button" className="btn btn-sm btn-outline-success py-0 px-2" onClick={() => openPartySheet(r.id)}>
                              Sheet {r.accountCode}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            )}

            {/* VIEW C: WORKBOOK SUMMARY SHEET (Sheet 1 matching Payable, Investment, Profit, Share Capital, Salary) */}
            {activeWorkbookId !== 'master' && activeSheetView === 'summary' && (
              <table className="excel-table">
                <thead>
                  <tr className="excel-col-letters">
                    <th></th>
                    {excelColLetters(8).map((l) => <th key={l}>{l}</th>)}
                  </tr>
                  <tr className="excel-col-titles">
                    <th className="excel-row-num">#</th>
                    <th style={{ width: '72px' }}>Sl. No</th>
                    <th>Name</th>
                    <th>{activeMeta.workLabel}</th>
                    <th>Site / Company</th>
                    <th className="text-end">{activeMeta.creditLabel}</th>
                    <th className="text-end">{activeMeta.debitLabel}</th>
                    <th className="text-end">Total / Balance (৳)</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="excel-sheet-banner">
                    <td className="excel-row-num">1</td>
                    <td colSpan={8} className="fw-bold fs-6 text-uppercase">
                      {filterCompany || activeWorkbook.defaultCompany}
                    </td>
                  </tr>
                  <tr className="excel-sheet-banner">
                    <td className="excel-row-num">2</td>
                    <td colSpan={8} className="small text-muted">{activeWorkbook.defaultFiscal}</td>
                  </tr>
                  <tr className="excel-sheet-banner">
                    <td className="excel-row-num">3</td>
                    <td colSpan={8} className="fw-semibold" style={{ color: 'var(--excel-green)' }}>
                      {activeWorkbook.sheetTitle}
                    </td>
                  </tr>
                  {loading ? (
                    <tr><td colSpan={9} className="text-center py-4 text-muted">Loading Excel sheet...</td></tr>
                  ) : accounts.length === 0 ? (
                    <tr><td colSpan={9} className="text-center py-4 text-muted">No rows found in {activeWorkbook.fileName}. Click &quot;New Sheet&quot; to add one.</td></tr>
                  ) : (
                    accounts.map((acc, idx) => (
                      <tr
                        key={acc.id}
                        onClick={() => setSelectedCellInfo({
                          ref: `E${idx + 6}`,
                          formula: `='${acc.accountCode}'!Total (${acc.accountName}) = SUM(Cr) - SUM(Dr) = ${formatBdtCurrency(acc.balance)}`,
                        })}
                      >
                        <td className="excel-row-num">{idx + 6}</td>
                        <td className="font-monospace text-center fw-semibold">{acc.accountCode}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 text-start fw-bold text-decoration-none"
                            style={{ color: 'var(--text-main)' }}
                            onClick={() => openPartySheet(acc.id)}
                          >
                            {acc.accountName}
                          </button>
                        </td>
                        <td className="small">{acc.designationOrWork || '—'}</td>
                        <td className="small text-muted">{acc.buildingName || acc.company}</td>
                        <td className="text-end font-monospace">{formatBdt(acc.totalCredit)}</td>
                        <td className="text-end font-monospace">{formatBdt(acc.totalDebit)}</td>
                        <td className={`text-end font-monospace fw-bold ${acc.balance < 0 ? 'text-success' : acc.balance > 0 ? 'text-danger' : ''}`}>
                          {formatBdt(acc.balance)}
                        </td>
                        <td className="text-center text-nowrap">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary py-0 px-1 me-1"
                            onClick={() => openQuickVoucher(acc, 'credit')}
                            title="Add Credit / Bill row"
                          >
                            +Cr
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-success py-0 px-1 me-1"
                            onClick={() => openQuickVoucher(acc, 'debit')}
                            title="Add Debit / Cash row"
                          >
                            -Dr
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-success py-0 px-2 me-1"
                            style={{ backgroundColor: '#217346', borderColor: '#185c37' }}
                            onClick={() => openPartySheet(acc.id)}
                          >
                            Sheet ({acc.transactionCount})
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary py-0 px-1 me-1"
                            onClick={() => openEditAccountModal(acc)}
                            title="Edit party details"
                          >
                            <i className="bi bi-pencil" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger py-0 px-1"
                            onClick={() => handleDeleteAccount(acc)}
                            title="Delete party sheet"
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                  {accounts.length > 0 && (
                    <tr className="excel-total-row">
                      <td className="excel-row-num">{accounts.length + 7}</td>
                      <td colSpan={4} className="text-end">Total Amount =</td>
                      <td className="text-end font-monospace">{formatBdt(registerTotals.credit)}</td>
                      <td className="text-end font-monospace">{formatBdt(registerTotals.debit)}</td>
                      <td className="text-end font-monospace">{formatBdt(registerTotals.balance)}</td>
                      <td />
                    </tr>
                  )}
                  <tr>
                    <td className="excel-row-num">{accounts.length + 10}</td>
                    <td colSpan={8} className="py-3 small text-muted">
                      <div className="d-flex flex-wrap justify-content-around text-center">
                        <span><strong>Accountant</strong> (Hishab Rokkhok)</span>
                        <span><strong>Auditor / Inspector</strong> (Poridorshok)</span>
                        {activeCategory.startsWith('Director') && (
                          <>
                            <span><strong>Managing Director</strong></span>
                            <span><strong>Chairman</strong></span>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            )}

            {/* VIEW D: SUBSIDIARY PARTY SHEET ('01', '02', ... EXACT EXCEL LEDGER) */}
            {typeof activeSheetView === 'number' && selectedLedger?.account && sheetHeaderForm && (
              <div>
                {/* Inline Row 4-5 Party Sheet Header Editor */}
                <form onSubmit={handleSaveSheetHeader} className="p-2 border-bottom" style={{ backgroundColor: 'var(--excel-chrome-bg)' }}>
                  <div className="row g-2 align-items-end">
                    <div className="col-4 col-md-1">
                      <label className="form-label small fw-bold mb-0">Sl/Code</label>
                      <input
                        type="text"
                        className="form-control form-control-sm excel-cell-input"
                        value={sheetHeaderForm.accountCode}
                        onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, accountCode: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-8 col-md-3">
                      <label className="form-label small fw-bold mb-0">Row 4: Party / Person Name</label>
                      <input
                        type="text"
                        className="form-control form-control-sm excel-cell-input fw-bold"
                        value={sheetHeaderForm.accountName}
                        onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, accountName: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-6 col-md-2">
                      <label className="form-label small fw-bold mb-0">Row 5: {activeMeta.workLabel}</label>
                      <input
                        type="text"
                        className="form-control form-control-sm excel-cell-input"
                        value={sheetHeaderForm.designationOrWork}
                        onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, designationOrWork: e.target.value })}
                      />
                    </div>
                    <div className="col-6 col-md-2">
                      <label className="form-label small fw-bold mb-0">Company</label>
                      <select
                        className="form-select form-select-sm excel-cell-input"
                        value={sheetHeaderForm.company}
                        onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, company: e.target.value })}
                      >
                        <option value="Recent Living Ltd">Recent Living Ltd</option>
                        <option value="Recent Properties Ltd">Recent Properties Ltd</option>
                      </select>
                    </div>
                    <div className="col-6 col-md-2">
                      <label className="form-label small fw-bold mb-0">Site</label>
                      <select
                        className="form-select form-select-sm excel-cell-input"
                        value={sheetHeaderForm.buildingId}
                        onChange={(e) => setSheetHeaderForm({ ...sheetHeaderForm, buildingId: e.target.value })}
                      >
                        <option value="">General</option>
                        {buildings.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                      </select>
                    </div>
                    <div className="col-6 col-md-2 d-flex gap-1">
                      <button type="submit" className="btn btn-sm btn-success w-100" disabled={savingHeader}>
                        {savingHeader ? 'Saving...' : 'Save Header'}
                      </button>
                      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setActiveSheetView('summary')} title="Back to Summary Sheet">
                        <i className="bi bi-grid" />
                      </button>
                    </div>
                  </div>

                  {/* 1-Click Excel Quick Preset Buttons for New Row */}
                  <div className="d-flex flex-wrap align-items-center gap-1 mt-2 pt-2 border-top">
                    <span className="small fw-semibold text-muted me-1">Quick Row Preset:</span>
                    {(CATEGORY_META[selectedLedger.account.category]?.presets || []).map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        className="btn btn-sm btn-outline-success py-0 px-2"
                        onClick={() => applyPresetToNewRow(p)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </form>

                {ledgerLoading ? (
                  <div className="text-center py-5 text-muted">Loading Excel sheet rows...</div>
                ) : (
                  <form onSubmit={handleAddInlineRow}>
                    <table className="excel-table">
                      <thead>
                        <tr className="excel-col-letters">
                          <th></th>
                          {excelColLetters(12).map((l) => <th key={l}>{l}</th>)}
                        </tr>
                        <tr className="excel-col-titles">
                          <th className="excel-row-num">#</th>
                          <th>Date (Tarikh)</th>
                          <th>Particulars / Description (Biboron)</th>
                          <th>Memo / Vch</th>
                          <th>Month</th>
                          <th>Qty × Rate</th>
                          <th>Kind</th>
                          <th>Site</th>
                          <th>Method</th>
                          <th className="text-end">{CATEGORY_META[selectedLedger.account.category]?.creditLabel || 'Credit (৳)'}</th>
                          <th className="text-end">{CATEGORY_META[selectedLedger.account.category]?.debitLabel || 'Debit (৳)'}</th>
                          <th className="text-end">Total / Balance</th>
                          <th className="text-center">Edit</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="excel-sheet-banner">
                          <td className="excel-row-num">1</td>
                          <td colSpan={12} className="fw-bold">{sheetHeaderForm.company} — {sheetHeaderForm.fiscalPeriod}</td>
                        </tr>
                        <tr className="excel-sheet-banner">
                          <td className="excel-row-num">4</td>
                          <td colSpan={12} className="fw-bold" style={{ color: 'var(--excel-green)' }}>
                            Sheet {sheetHeaderForm.accountCode}: {sheetHeaderForm.accountName} {sheetHeaderForm.designationOrWork ? `(${sheetHeaderForm.designationOrWork})` : ''}
                          </td>
                        </tr>

                        {selectedLedger.transactions.map((t, idx) => (
                          editingTxId === t.id && editTxForm ? (
                            <tr key={t.id} className="table-warning">
                              <td className="excel-row-num">{idx + 7}</td>
                              <td><input type="date" className="form-control form-control-sm excel-cell-input" value={editTxForm.entryDate} onChange={(e) => setEditTxForm({ ...editTxForm, entryDate: e.target.value })} /></td>
                              <td><input type="text" className="form-control form-control-sm excel-cell-input" style={{ minWidth: '165px' }} value={editTxForm.description} onChange={(e) => setEditTxForm({ ...editTxForm, description: e.target.value })} required /></td>
                              <td><input type="text" className="form-control form-control-sm excel-cell-input" style={{ width: '90px' }} value={editTxForm.voucherNo} onChange={(e) => setEditTxForm({ ...editTxForm, voucherNo: e.target.value })} /></td>
                              <td>
                                <select className="form-select form-select-sm excel-cell-input" value={editTxForm.periodMonth} onChange={(e) => setEditTxForm({ ...editTxForm, periodMonth: e.target.value })}>
                                  <option value="">—</option>
                                  {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                                </select>
                              </td>
                              <td>
                                <div className="d-flex gap-1">
                                  <input type="number" step="0.01" placeholder="Qty" className="form-control form-control-sm excel-cell-input" style={{ width: '55px' }} value={editTxForm.unitQty} onChange={(e) => setEditTxForm({ ...editTxForm, unitQty: e.target.value })} />
                                  <input type="number" step="0.01" placeholder="Rate" className="form-control form-control-sm excel-cell-input" style={{ width: '70px' }} value={editTxForm.unitRate} onChange={(e) => setEditTxForm({ ...editTxForm, unitRate: e.target.value })} />
                                </div>
                              </td>
                              <td>
                                <select className="form-select form-select-sm excel-cell-input" value={editTxForm.entryKind} onChange={(e) => setEditTxForm({ ...editTxForm, entryKind: e.target.value })}>
                                  <option value="">Auto</option>
                                  {ENTRY_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
                                </select>
                              </td>
                              <td>
                                <select className="form-select form-select-sm excel-cell-input" value={editTxForm.buildingId} onChange={(e) => setEditTxForm({ ...editTxForm, buildingId: e.target.value })}>
                                  <option value="">—</option>
                                  {buildings.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                                </select>
                              </td>
                              <td>
                                <select className="form-select form-select-sm excel-cell-input" value={editTxForm.paymentMethod} onChange={(e) => setEditTxForm({ ...editTxForm, paymentMethod: e.target.value })}>
                                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                                </select>
                              </td>
                              <td><input type="number" step="0.01" min="0" className="form-control form-control-sm excel-cell-input text-end" style={{ width: '95px' }} value={editTxForm.creditAmount} onChange={(e) => setEditTxForm({ ...editTxForm, creditAmount: e.target.value })} /></td>
                              <td><input type="number" step="0.01" min="0" className="form-control form-control-sm excel-cell-input text-end" style={{ width: '95px' }} value={editTxForm.debitAmount} onChange={(e) => setEditTxForm({ ...editTxForm, debitAmount: e.target.value })} /></td>
                              <td className="text-end small text-muted">—</td>
                              <td className="text-center text-nowrap">
                                <button type="button" className="btn btn-sm btn-success py-0 px-2 me-1" onClick={handleSaveInlineEdit} disabled={savingEditRow}>Save</button>
                                <button type="button" className="btn btn-sm btn-outline-secondary py-0 px-1" onClick={() => setEditingTxId(null)}>Esc</button>
                              </td>
                            </tr>
                          ) : (
                            <tr
                              key={t.id}
                              onClick={() => setSelectedCellInfo({
                                ref: `'${sheetHeaderForm.accountCode}'!K${idx + 7}`,
                                formula: `=PreviousBal + (${t.creditAmount}) - (${t.debitAmount}) => ${formatBdtCurrency(t.runningBalance)}`,
                              })}
                              onDoubleClick={() => startInlineEdit(t)}
                              title="Double-click row to edit cell values inline"
                            >
                              <td className="excel-row-num">{idx + 7}</td>
                              <td className="text-nowrap font-monospace small">{String(t.entryDate).slice(0, 10)}</td>
                              <td className="small">{t.description}</td>
                              <td className="font-monospace small">{t.voucherNo || '—'}</td>
                              <td className="small">{t.periodMonth || '—'}</td>
                              <td className="small font-monospace text-nowrap">
                                {t.unitQty && t.unitRate ? `${t.unitQty} × ${Number(t.unitRate).toLocaleString()}` : '—'}
                              </td>
                              <td className="small">{t.entryKind || '—'}</td>
                              <td className="small text-muted">{t.buildingName || '—'}</td>
                              <td className="small text-muted">{t.paymentMethod}</td>
                              <td className="text-end font-monospace">{t.creditAmount > 0 ? formatBdt(t.creditAmount) : ''}</td>
                              <td className="text-end font-monospace">{t.debitAmount > 0 ? formatBdt(t.debitAmount) : ''}</td>
                              <td className={`text-end font-monospace fw-bold ${t.runningBalance < 0 ? 'text-success' : 'text-danger'}`}>
                                {formatBdt(t.runningBalance)}
                              </td>
                              <td className="text-center text-nowrap">
                                <button type="button" className="btn btn-sm btn-outline-primary py-0 px-1 me-1" onClick={() => startInlineEdit(t)} title="Edit row">
                                  <i className="bi bi-pencil" />
                                </button>
                                <button type="button" className="btn btn-sm btn-outline-danger py-0 px-1" onClick={() => handleDeleteVoucher(t)} title="Delete row">
                                  <i className="bi bi-trash" />
                                </button>
                              </td>
                            </tr>
                          )
                        ))}

                        {/* Next Blank Excel Row (N+1) Ready to Type */}
                        <tr style={{ backgroundColor: 'var(--excel-green-tint)' }}>
                          <td className="excel-row-num">+</td>
                          <td>
                            <input
                              type="date"
                              className="form-control form-control-sm excel-cell-input"
                              value={newRow.entryDate}
                              onChange={(e) => setNewRow({ ...newRow, entryDate: e.target.value })}
                              aria-label="New entry date"
                            />
                          </td>
                          <td>
                            <input
                              ref={newDescRef}
                              type="text"
                              placeholder="Type particulars (Bill / Memo / Cash)..."
                              className="form-control form-control-sm excel-cell-input"
                              style={{ minWidth: '175px' }}
                              value={newRow.description}
                              onChange={(e) => setNewRow({ ...newRow, description: e.target.value })}
                              aria-label="New entry description"
                              required
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              placeholder="Memo #"
                              className="form-control form-control-sm excel-cell-input"
                              style={{ width: '90px' }}
                              value={newRow.voucherNo}
                              onChange={(e) => setNewRow({ ...newRow, voucherNo: e.target.value })}
                              aria-label="New memo number"
                            />
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm excel-cell-input"
                              value={newRow.periodMonth}
                              onChange={(e) => setNewRow({ ...newRow, periodMonth: e.target.value })}
                              aria-label="Month"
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
                                className="form-control form-control-sm excel-cell-input"
                                style={{ width: '55px' }}
                                value={newRow.unitQty}
                                onChange={(e) => setNewRow((prev) => applyQtyRateChange(prev, 'unitQty', e.target.value))}
                                aria-label="Qty"
                              />
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="Rate"
                                className="form-control form-control-sm excel-cell-input"
                                style={{ width: '70px' }}
                                value={newRow.unitRate}
                                onChange={(e) => setNewRow((prev) => applyQtyRateChange(prev, 'unitRate', e.target.value))}
                                aria-label="Rate"
                              />
                            </div>
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm excel-cell-input"
                              value={newRow.entryKind}
                              onChange={(e) => setNewRow({ ...newRow, entryKind: e.target.value })}
                              aria-label="Entry kind"
                            >
                              {ENTRY_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
                            </select>
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm excel-cell-input"
                              value={newRow.buildingId}
                              onChange={(e) => setNewRow({ ...newRow, buildingId: e.target.value })}
                              aria-label="Site"
                            >
                              <option value="">Site</option>
                              {buildings.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                            </select>
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm excel-cell-input"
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
                              className="form-control form-control-sm excel-cell-input text-end"
                              style={{ width: '95px' }}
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
                              className="form-control form-control-sm excel-cell-input text-end"
                              style={{ width: '95px' }}
                              value={newRow.debitAmount}
                              onChange={(e) => setNewRow({ ...newRow, debitAmount: e.target.value })}
                              aria-label="Debit amount"
                            />
                          </td>
                          <td className="text-end small font-monospace text-muted">Auto</td>
                          <td className="text-center">
                            <button
                              type="submit"
                              className="btn btn-sm btn-success py-0 px-2 text-nowrap fw-semibold"
                              style={{ backgroundColor: '#217346', borderColor: '#185c37' }}
                              disabled={savingNewRow}
                            >
                              {savingNewRow ? '...' : '+ Add'}
                            </button>
                          </td>
                        </tr>

                        {/* Sheet Grand Total Row */}
                        <tr className="excel-total-row">
                          <td className="excel-row-num">{selectedLedger.transactions.length + 8}</td>
                          <td colSpan={8} className="text-end">Total Amount =</td>
                          <td className="text-end font-monospace">{formatBdt(selectedLedger.account.totalCredit)}</td>
                          <td className="text-end font-monospace">{formatBdt(selectedLedger.account.totalDebit)}</td>
                          <td className="text-end font-monospace">{formatBdt(selectedLedger.account.balance)}</td>
                          <td />
                        </tr>
                      </tbody>
                    </table>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Right-side Excel Column K/M Month Helper Panel (on Salary & InvestmentProfit) */}
          {showMonthSidebar && (
            <div className="border-start p-2" style={{ minWidth: '175px', backgroundColor: 'var(--excel-chrome-bg)' }}>
              <div className="small fw-bold text-center border-bottom pb-1 mb-2" style={{ color: 'var(--excel-green)' }}>
                Col K/M Quick Schedule
              </div>
              {activeCategory === 'Salary' && (
                <div className="d-grid gap-1 mb-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary py-0 text-start"
                    onClick={() => {
                      if (typeof activeSheetView === 'number') {
                        applyPresetToNewRow({ description: 'Advance Payment (Cash)', entryKind: 'Advance', paymentMethod: 'Cash', side: 'dr' });
                      } else if (accounts[0]) {
                        openQuickVoucher(accounts[0], 'debit');
                      }
                    }}
                  >
                    Advance (Ogriim)
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-success py-0 text-start"
                    onClick={() => {
                      if (typeof activeSheetView === 'number') {
                        applyPresetToNewRow({ description: 'Cash Account Payment', entryKind: 'Cash', paymentMethod: 'Cash', side: 'dr' });
                      } else if (accounts[0]) {
                        openQuickVoucher(accounts[0], 'debit');
                      }
                    }}
                  >
                    Cash (Nagadan)
                  </button>
                </div>
              )}
              <div className="d-grid gap-1">
                {MONTHS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className="btn btn-sm btn-outline-secondary py-0 text-start font-monospace"
                    style={{ fontSize: '0.76rem' }}
                    onClick={() => {
                      if (typeof activeSheetView === 'number') {
                        applyPresetToNewRow({
                          description: `${activeCategory === 'Salary' ? 'Monthly Salary Accrued' : 'Monthly Investment Profit'} - ${m}`,
                          periodMonth: m,
                          entryKind: activeCategory === 'Salary' ? 'Salary' : 'Profit',
                          paymentMethod: 'Journal / Bill',
                          side: 'cr',
                        });
                      } else if (accounts[0]) {
                        openPartySheet(accounts[0].id);
                      }
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 3. Authentic Bottom Excel Sheet Tabs Bar */}
        <div
          className="excel-bottom-tabs"
          role="tablist"
          aria-label="Workbook Bottom Sheet Tabs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSheetView === 'summary'}
            className="excel-sheet-tab"
            onClick={() => {
              setActiveSheetView('summary');
              setSelectedLedger(null);
              setSelectedCellInfo({ ref: 'Summary!E', formula: `=SUM('${activeWorkbook.shortLabel}'!Credit)-SUM(Debit)` });
            }}
          >
            <i className="bi bi-table me-1" />
            {activeWorkbookId === 'master' ? 'Master Summary' : activeWorkbookId === 'Payable' ? 'Payable' : 'Summary (Sheet1)'}
          </button>

          {(activeWorkbookId === 'Payable' || activeWorkbookId === 'master') && (
            <button
              type="button"
              role="tab"
              aria-selected={activeSheetView === 'pending'}
              className="excel-sheet-tab"
              onClick={() => {
                setActiveSheetView('pending');
                setSelectedLedger(null);
                setSelectedCellInfo({ ref: 'Sheet1!C', formula: '=MonthlyPendingRequirement(Payable, Salary, Profit)' });
              }}
            >
              <i className="bi bi-calendar-check me-1" />Sheet1 (Monthly Pending)
            </button>
          )}

          {activeWorkbookId === 'master' && (
            <button
              type="button"
              role="tab"
              aria-selected={activeSheetView === 'vouchers'}
              className="excel-sheet-tab"
              onClick={() => {
                setActiveSheetView('vouchers');
                setSelectedLedger(null);
                setSelectedCellInfo({ ref: 'Journal!A:I', formula: `=VoucherJournal(Latest ${vouchers.length} rows)` });
              }}
            >
              <i className="bi bi-journal-text me-1" />All Vouchers Journal
            </button>
          )}

          {activeWorkbookId !== 'master' && accounts.map((acc) => {
            const selected = activeSheetView === acc.id;
            return (
              <button
                key={acc.id}
                ref={(el) => { sheetTabRefs.current[acc.id] = el; }}
                type="button"
                role="tab"
                aria-selected={selected}
                className="excel-sheet-tab"
                onClick={() => openPartySheet(acc.id)}
                title={`${acc.accountCode}: ${acc.accountName}`}
              >
                {acc.accountCode} {acc.accountName.length > 18 ? `${acc.accountName.slice(0, 18)}…` : acc.accountName}
              </button>
            );
          })}

          {activeWorkbookId !== 'master' && (
            <button
              type="button"
              className="excel-sheet-tab text-success fw-bold"
              onClick={openCreateAccountModal}
              title="Insert new party worksheet"
            >
              + New Sheet
            </button>
          )}
        </div>
      </div>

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
                <h5 className="modal-title fw-bold">{accountForm.id ? 'Edit Sheet Account' : 'Insert New Worksheet / Party'}</h5>
                <button type="button" className="btn-close" onClick={() => setShowAccountModal(false)} aria-label="Close" />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-12 col-sm-4">
                    <label className="form-label fw-semibold">Sheet Tab / Sl Code</label>
                    <input type="text" className="form-control" placeholder="Auto if blank (e.g. 25)" value={accountForm.accountCode} onChange={(e) => setAccountForm({ ...accountForm, accountCode: e.target.value })} />
                  </div>
                  <div className="col-12 col-sm-8">
                    <label className="form-label fw-semibold">Party / Person Name *</label>
                    <input type="text" className="form-control" required value={accountForm.accountName} onChange={(e) => setAccountForm({ ...accountForm, accountName: e.target.value })} />
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Workbook Category</label>
                    <select className="form-select" value={accountForm.category} onChange={(e) => setAccountForm({ ...accountForm, category: e.target.value })}>
                      {Object.entries(CATEGORY_META).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Company</label>
                    <select className="form-select" value={accountForm.company} onChange={(e) => setAccountForm({ ...accountForm, company: e.target.value })}>
                      <option value="Recent Living Ltd">Recent Living Ltd</option>
                      <option value="Recent Properties Ltd">Recent Properties Ltd</option>
                    </select>
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="form-label fw-semibold">Linked Site</label>
                    <select className="form-select" value={accountForm.buildingId} onChange={(e) => setAccountForm({ ...accountForm, buildingId: e.target.value })}>
                      <option value="">General / Head Office</option>
                      {buildings.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                    </select>
                  </div>
                  <div className="col-12 col-sm-6">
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
                        <label className="form-label fw-semibold">Opening Debit (৳)</label>
                        <input type="number" step="0.01" min="0" className="form-control" value={accountForm.openingDebit} onChange={(e) => setAccountForm({ ...accountForm, openingDebit: e.target.value })} />
                      </div>
                    </>
                  )}
                </div>
              </div>
              <div className="modal-footer border-top">
                <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setShowAccountModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-success rounded-pill px-4 fw-semibold" style={{ backgroundColor: '#217346', borderColor: '#185c37' }} disabled={savingAccount}>
                  {savingAccount ? 'Saving...' : 'Save Sheet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Entry Modal (+Cr / -Dr from Summary Row) */}
      {showVoucherModal && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(10, 14, 24, 0.72)' }} role="dialog" aria-modal="true">
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <form
              className="modal-content glass-card"
              style={{ backgroundColor: 'var(--bg-body)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' }}
              onSubmit={handleSaveVoucherModal}
            >
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">Insert Excel Ledger Entry</h5>
                <button type="button" className="btn-close" onClick={() => setShowVoucherModal(false)} aria-label="Close" />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-6">
                    <label className="form-label fw-semibold">Date (Tarikh)</label>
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
                  <div className="col-6 col-sm-4">
                    <label className="form-label fw-semibold">Kind</label>
                    <select className="form-select" value={voucherForm.entryKind} onChange={(e) => setVoucherForm({ ...voucherForm, entryKind: e.target.value })}>
                      {ENTRY_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
                    </select>
                  </div>
                  <div className="col-6 col-sm-4">
                    <label className="form-label fw-semibold">Month</label>
                    <select className="form-select" value={voucherForm.periodMonth} onChange={(e) => setVoucherForm({ ...voucherForm, periodMonth: e.target.value })}>
                      <option value="">None</option>
                      {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div className="col-12 col-sm-4">
                    <label className="form-label fw-semibold">Method</label>
                    <select className="form-select" value={voucherForm.paymentMethod} onChange={(e) => setVoucherForm({ ...voucherForm, paymentMethod: e.target.value })}>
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
                      onChange={(e) => setVoucherForm((prev) => applyQtyRateChange(prev, 'unitQty', e.target.value))}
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
                      onChange={(e) => setVoucherForm((prev) => applyQtyRateChange(prev, 'unitRate', e.target.value))}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Credit (৳)</label>
                    <input type="number" step="0.01" min="0" className="form-control" value={voucherForm.creditAmount} onChange={(e) => setVoucherForm({ ...voucherForm, creditAmount: e.target.value })} />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-semibold">Debit (৳)</label>
                    <input type="number" step="0.01" min="0" className="form-control" value={voucherForm.debitAmount} onChange={(e) => setVoucherForm({ ...voucherForm, debitAmount: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer border-top">
                <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setShowVoucherModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-success rounded-pill px-4 fw-semibold" style={{ backgroundColor: '#217346', borderColor: '#185c37' }} disabled={savingVoucher}>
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
