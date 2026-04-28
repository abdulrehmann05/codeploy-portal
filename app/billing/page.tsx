'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Invoice {
  id: string;
  invoiceNumber: string;
  title: string;
  amount: number;
  status: 'paid' | 'unpaid' | 'overdue';
  dueDate: string;
  createdAt: string;
  lineItems: { description: string; amount: number }[];
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  paid: { label: 'Paid', color: '#22C55E', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.2)' },
  unpaid: { label: 'Unpaid', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)' },
  overdue: { label: 'Overdue', color: '#EF4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)' },
};

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'unpaid', label: 'Unpaid' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'paid', label: 'Paid' },
];

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export default function BillingPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        const res = await fetch('/api/billing');
        if (res.ok) {
          const data = await res.json();
          setInvoices(data.invoices || []);
        }
      } catch {
        console.error('Failed to fetch invoices');
      } finally {
        setLoading(false);
      }
    };
    fetchInvoices();
  }, []);

  const filtered = activeTab === 'all'
    ? invoices
    : invoices.filter((inv) => inv.status === activeTab);

  const totalUnpaid = invoices
    .filter((inv) => inv.status === 'unpaid' || inv.status === 'overdue')
    .reduce((sum, inv) => sum + inv.amount, 0);

  const counts = {
    all: invoices.length,
    unpaid: invoices.filter((i) => i.status === 'unpaid').length,
    overdue: invoices.filter((i) => i.status === 'overdue').length,
    paid: invoices.filter((i) => i.status === 'paid').length,
  };

  return (
    <Layout>
      <div style={{ maxWidth: '860px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '28px' }} className="billing-header">
          <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '4px' }}>
            Billing
          </h1>
          <p style={{ fontSize: '14px', color: '#555' }}>
            View and manage your invoices.
          </p>
        </div>

        {/* Summary cards */}
        <div className="summary-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '28px' }}>
          {[
            { label: 'Total Invoices', value: counts.all, color: '#fff', icon: '🧾' },
            { label: 'Pending Payment', value: formatCurrency(totalUnpaid), color: '#F59E0B', icon: '⏳' },
            { label: 'Overdue', value: counts.overdue, color: '#EF4444', icon: '⚠️' },
          ].map((card) => (
            <div key={card.label} className="summary-card" style={{
              backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
              borderRadius: '16px', padding: '20px',
            }}>
              <div style={{ fontSize: '20px', marginBottom: '10px' }}>{card.icon}</div>
              <p className="summary-value" style={{ fontSize: '22px', fontWeight: 900, color: card.color, marginBottom: '4px' }}>
                {card.value}
              </p>
              <p className="summary-label" style={{ fontSize: '12px', color: '#555' }}>{card.label}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="tabs-row" style={{ display: 'flex', gap: '4px', marginBottom: '20px', borderBottom: '1px solid #1E1E1E' }}>
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className="tab-btn"
              style={{
                padding: '8px 16px', fontSize: '13px',
                fontWeight: activeTab === tab.key ? 700 : 400,
                color: activeTab === tab.key ? '#F9A619' : '#555',
                background: 'none', border: 'none', cursor: 'pointer',
                borderBottom: activeTab === tab.key ? '2px solid #F9A619' : '2px solid transparent',
                marginBottom: '-1px', transition: 'all 0.15s',
                display: 'flex', alignItems: 'center', gap: '6px',
              }}
            >
              {tab.label}
              {counts[tab.key as keyof typeof counts] > 0 && (
                <span style={{
                  fontSize: '10px', fontWeight: 700,
                  backgroundColor: activeTab === tab.key ? 'rgba(249,166,25,0.15)' : '#1E1E1E',
                  color: activeTab === tab.key ? '#F9A619' : '#555',
                  padding: '1px 6px', borderRadius: '10px',
                }}>
                  {counts[tab.key as keyof typeof counts]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '300px' }}>
            <svg style={{ animation: 'spin 1s linear infinite' }} width="24" height="24" fill="none" viewBox="0 0 24 24">
              <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
              <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{
            backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
            borderRadius: '20px', padding: '60px 24px', textAlign: 'center',
          }}>
            <div style={{
              width: '48px', height: '48px', borderRadius: '14px',
              backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px', fontSize: '20px',
            }}>
              🧾
            </div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#fff', marginBottom: '6px' }}>
              {activeTab === 'all' ? 'No invoices yet' : `No ${activeTab} invoices`}
            </h3>
            <p style={{ fontSize: '13px', color: '#555' }}>
              {activeTab === 'all' ? 'Your invoices will appear here once created by Codeploy.' : 'No invoices with this status.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filtered.map((invoice) => {
              const statusCfg = STATUS_CONFIG[invoice.status];
              return (
                <div
                  key={invoice.id}
                  onClick={() => router.push(`/billing/${invoice.id}`)}
                  className="invoice-row"
                  style={{
                    backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
                    borderRadius: '16px', padding: '18px 20px',
                    cursor: 'pointer', transition: 'border-color 0.15s',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    gap: '16px',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#2A2A2A'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#1E1E1E'; }}
                >
                  {/* Left: icon + info */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: 0 }}>
                    <div className="invoice-icon" style={{
                      width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
                      backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.15)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px',
                    }}>
                      🧾
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <p className="invoice-title" style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>
                          {invoice.title}
                        </p>
                        <span style={{ fontSize: '11px', color: '#444' }}>#{invoice.invoiceNumber}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '11px', color: '#555' }}>
                          Due {formatDate(invoice.dueDate)}
                        </span>
                        <span className="invoice-issued" style={{ fontSize: '11px', color: '#444' }}>
                          Issued {formatDate(invoice.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: amount + status + arrow */}
                  <div className="invoice-right" style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                    <p className="invoice-amount" style={{ fontSize: '16px', fontWeight: 900, color: '#fff' }}>
                      {formatCurrency(invoice.amount)}
                    </p>
                    <span className="invoice-status" style={{
                      fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px',
                      backgroundColor: statusCfg.bg, color: statusCfg.color, border: `1px solid ${statusCfg.border}`,
                      whiteSpace: 'nowrap',
                    }}>
                      {statusCfg.label}
                    </span>
                    <svg className="invoice-arrow" width="14" height="14" fill="none" stroke="#333" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M8.25 4.5l7.5 7.5-7.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        /* ── Consistent invoice row heights (all breakpoints) ── */
        .invoice-row {
          align-items: center !important;
          min-height: 76px !important;
        }
        .invoice-title {
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          max-width: 260px !important;
        }

        /* ── Tablet (≤768px) ── */
        @media (max-width: 768px) {
          .billing-header { margin-bottom: 20px !important; }
          .summary-grid { gap: 10px !important; margin-bottom: 20px !important; }
          .summary-card { padding: 16px !important; border-radius: 14px !important; }
          .summary-value { font-size: '18px' !important; }
          .invoice-row { padding: 14px 16px !important; gap: 12px !important; }
          .tab-btn { padding: 8px 12px !important; font-size: 12px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          /* Header */
          .billing-header h1 { font-size: 20px !important; }
          .billing-header p  { font-size: 13px !important; }
          .billing-header    { margin-bottom: 16px !important; }

          /* Summary cards — stay 3-col but very compact */
          .summary-grid {
            grid-template-columns: repeat(3, 1fr) !important;
            gap: 8px !important;
            margin-bottom: 16px !important;
          }
          .summary-card {
            padding: 12px 10px !important;
            border-radius: 12px !important;
          }
          .summary-card > div:first-child { font-size: 16px !important; margin-bottom: 6px !important; }
          .summary-value { font-size: 16px !important; margin-bottom: 2px !important; }
          .summary-label { font-size: 10px !important; }

          /* Tabs */
          .tab-btn { padding: 7px 10px !important; font-size: 12px !important; gap: 4px !important; }

          /* Invoice rows */
          .invoice-row {
            padding: 12px 14px !important;
            gap: 10px !important;
            border-radius: 14px !important;
          }
          .invoice-icon { width: 34px !important; height: 34px !important; font-size: 14px !important; border-radius: 8px !important; }
          .invoice-title { font-size: 13px !important; max-width: 120px !important; }
          .invoice-issued { display: none !important; }
          .invoice-amount { font-size: 14px !important; }
          .invoice-right { gap: 8px !important; }
          .invoice-arrow { display: none !important; }
        }
      `}</style>
    </Layout>
  );
}