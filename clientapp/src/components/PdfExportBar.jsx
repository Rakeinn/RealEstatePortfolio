import React, { useState } from 'react';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const YEARS = [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027];

/**
 * Shared PDF report export bar allowing Monthly, Yearly, or All-Time downloads
 * for both Inventory and Finance modules.
 */
export default function PdfExportBar({ buildUrl, buildCsvUrl, label = 'PDF Report', notify }) {
  const now = new Date();
  const [period, setPeriod] = useState('all'); // 'all' | 'yearly' | 'monthly'
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [downloading, setDownloading] = useState('');

  const triggerDownload = async (format = 'pdf') => {
    setDownloading(format);
    try {
      const builder = format === 'csv' ? buildCsvUrl : buildUrl;
      const url = builder({ period, year, month });
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) {
        throw new Error(`Could not generate ${format.toUpperCase()} (${res.status})`);
      }
      const blob = await res.blob();
      const cd = res.headers.get('content-disposition') || '';
      const utf8Match = cd.match(/filename\*=UTF-8''([^;\r\n]+)/i);
      const plainMatch = cd.match(/filename=(?:"([^"]+)"|([^;\r\n]+))/i);
      const parsedName = (utf8Match?.[1] ? decodeURIComponent(utf8Match[1].trim()) : (plainMatch?.[1] || plainMatch?.[2] || '')).trim();
      const ext = format === 'csv' ? 'csv' : 'pdf';
      const filename = parsedName || `${label.toLowerCase().replace(/\s+/g, '-')}-${period}.${ext}`;

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
      notify?.(`Downloaded ${filename}`);
    } catch (err) {
      notify?.(err.message || `Failed to download ${format.toUpperCase()} report.`, 'danger');
    } finally {
      setDownloading('');
    }
  };

  return (
    <div className="glass-card p-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
      <div className="d-flex align-items-center gap-2">
        <i className="bi bi-file-earmark-pdf-fill text-danger fs-5" />
        <div>
          <div className="small fw-bold">{label} Export</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
            Download Monthly, Yearly, or Complete statement PDF{buildCsvUrl ? ' / Excel CSV' : ''}
          </div>
        </div>
      </div>

      <div className="d-flex flex-wrap align-items-center gap-2">
        <select
          className="form-select form-select-sm"
          style={{ width: 'auto', minWidth: '130px' }}
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          aria-label="Report period"
        >
          <option value="all">All Together</option>
          <option value="yearly">Yearly</option>
          <option value="monthly">Monthly</option>
        </select>

        {(period === 'yearly' || period === 'monthly') && (
          <select
            className="form-select form-select-sm"
            style={{ width: 'auto', minWidth: '90px' }}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            aria-label="Report year"
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        )}

        {period === 'monthly' && (
          <select
            className="form-select form-select-sm"
            style={{ width: 'auto', minWidth: '125px' }}
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            aria-label="Report month"
          >
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
        )}

        <button
          type="button"
          className="btn btn-danger btn-sm rounded-pill px-3 fw-semibold"
          disabled={Boolean(downloading)}
          onClick={() => triggerDownload('pdf')}
        >
          <i className="bi bi-download me-1" />
          {downloading === 'pdf' ? 'Generating...' : 'Download PDF'}
        </button>

        {buildCsvUrl && (
          <button
            type="button"
            className="btn btn-success btn-sm rounded-pill px-3 fw-semibold"
            disabled={Boolean(downloading)}
            onClick={() => triggerDownload('csv')}
          >
            <i className="bi bi-file-earmark-spreadsheet me-1" />
            {downloading === 'csv' ? 'Exporting...' : 'Excel CSV'}
          </button>
        )}
      </div>
    </div>
  );
}
