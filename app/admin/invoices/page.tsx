'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

interface Invoice {
  id: string;
  invoiceNumber: string;
  title: string;
  amount: number;
  status: 'paid' | 'unpaid' | 'overdue';
  dueDate: string;
  createdAt: string;
  clientName: string;
  clientId: string;
  paymentPending?: boolean;
  paymentScreenshotUrl?: string;
  paymentSubmittedAt?: string;
}

interface Client {
  id: string;
  name: string;
  email: string;
}

interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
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
  { key: 'pending', label: 'Review Payment' },
];

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

function hasPaymentSubmitted(inv: Invoice): boolean {
  return inv.paymentPending === true || !!inv.paymentScreenshotUrl;
}

export default function AdminInvoicesPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [screenshotPreview, setScreenshotPreview] = useState<{ url: string; invoiceNumber: string } | null>(null);

  const [form, setForm] = useState({
    clientId: '',
    title: '',
    dueDate: '',
    notes: '',
  });
  const [lineItems, setLineItems] = useState<LineItem[]>([
    { description: '', quantity: 1, unitPrice: 0, amount: 0 },
  ]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [invRes, clientRes] = await Promise.all([
          fetch('/api/admin/invoices'),
          fetch('/api/admin/clients'),
        ]);
        if (invRes.ok) {
          const data = await invRes.json();
          setInvoices(data.invoices || []);
        }
        if (clientRes.ok) {
          const data = await clientRes.json();
          setClients(data.clients || []);
        }
      } catch {
        console.error('Failed to fetch data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleOpenCreate = () => {
    setForm({ clientId: '', title: '', dueDate: '', notes: '' });
    setLineItems([{ description: '', quantity: 1, unitPrice: 0, amount: 0 }]);
    setShowCreate(true);
  };

  const handleStatusChange = async (invoiceId: string, newStatus: string) => {
    setUpdatingId(invoiceId);
    try {
      const res = await fetch(`/api/billing/${invoiceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setInvoices((prev) =>
          prev.map((inv) => inv.id === invoiceId ? {
            ...inv,
            status: newStatus as Invoice['status'],
          } : inv)
        );
        toast.success('Status updated!');
      }
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  const updateLineItem = (index: number, field: keyof LineItem, value: string | number) => {
    const updated = [...lineItems];
    updated[index] = { ...updated[index], [field]: value };
    if (field === 'quantity' || field === 'unitPrice') {
      updated[index].amount = updated[index].quantity * updated[index].unitPrice;
    }
    setLineItems(updated);
  };

  const addLineItem = () => {
    setLineItems([...lineItems, { description: '', quantity: 1, unitPrice: 0, amount: 0 }]);
  };

  const removeLineItem = (index: number) => {
    if (lineItems.length === 1) return;
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const totalAmount = lineItems.reduce((sum, item) => sum + item.amount, 0);

  const handleCreateInvoice = async () => {
    if (!form.clientId) { toast.error('Please select a client'); return; }
    if (!form.title || !form.dueDate) { toast.error('Please fill in all required fields'); return; }
    if (lineItems.some((item) => !item.description || item.amount <= 0)) { toast.error('Please fill in all line items'); return; }
    setCreating(true);
    try {
      const res = await fetch('/api/admin/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: form.clientId,
          title: form.title,
          dueDate: form.dueDate,
          notes: form.notes,
          lineItems,
          amount: totalAmount,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setInvoices((prev) => [data.invoice, ...prev]);
        setShowCreate(false);
        setForm({ clientId: '', title: '', dueDate: '', notes: '' });
        setLineItems([{ description: '', quantity: 1, unitPrice: 0, amount: 0 }]);
        toast.success('Invoice created!');
      } else {
        toast.error(data.error || 'Failed to create invoice');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setCreating(false);
    }
  };

  const filtered = invoices
    .filter((inv) => {
      if (activeTab === 'pending') return hasPaymentSubmitted(inv);
      if (activeTab === 'all') return true;
      return inv.status === activeTab;
    })
    .filter((inv) =>
      search === '' ||
      inv.title.toLowerCase().includes(search.toLowerCase()) ||
      inv.clientName?.toLowerCase().includes(search.toLowerCase()) ||
      inv.invoiceNumber?.toLowerCase().includes(search.toLowerCase())
    );

  const counts = {
    all: invoices.length,
    unpaid: invoices.filter((i) => i.status === 'unpaid').length,
    overdue: invoices.filter((i) => i.status === 'overdue').length,
    paid: invoices.filter((i) => i.status === 'paid').length,
    pending: invoices.filter(hasPaymentSubmitted).length,
  };

  const totalRevenue = invoices
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + i.amount, 0);

  const inputStyle = {
    width: '100%', padding: '9px 12px', borderRadius: '10px',
    fontSize: '13px', color: '#fff', backgroundColor: '#212121',
    border: '1px solid #2A2A2A', outline: 'none',
    boxSizing: 'border-box' as const, fontFamily: 'inherit',
    transition: 'border-color 0.15s',
  };

  const labelStyle = {
    fontSize: '11px', fontWeight: 700 as const,
    letterSpacing: '1.5px', textTransform: 'uppercase' as const,
    color: '#616161', marginBottom: '6px', display: 'block' as const,
  };

  return (
    <Layout>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>

        {/* Header */}
        <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 className="page-title" style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '4px' }}>Invoices</h1>
            <p style={{ fontSize: '14px', color: '#555' }}>Create and manage client invoices.</p>
          </div>
          <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div className="stats-row" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { label: 'Total', value: String(counts.all), color: '#fff' },
                { label: 'Overdue', value: String(counts.overdue), color: '#EF4444' },
                { label: 'Revenue', value: formatCurrency(totalRevenue), color: '#22C55E' },
              ].map((stat) => (
                <div key={stat.label} className="stat-pill" style={{
                  backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
                  borderRadius: '12px', padding: '10px 16px', textAlign: 'center',
                }}>
                  <p style={{ fontSize: '18px', fontWeight: 900, color: stat.color }}>{stat.value}</p>
                  <p style={{ fontSize: '11px', color: '#555' }}>{stat.label}</p>
                </div>
              ))}
              {counts.pending > 0 && (
                <div
                  className="stat-pill"
                  onClick={() => setActiveTab('pending')}
                  style={{
                    backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.2)',
                    borderRadius: '12px', padding: '10px 16px', textAlign: 'center', cursor: 'pointer',
                  }}
                >
                  <p style={{ fontSize: '18px', fontWeight: 900, color: '#F9A619' }}>{counts.pending}</p>
                  <p style={{ fontSize: '11px', color: '#F9A619' }}>Review Payment</p>
                </div>
              )}
            </div>
            <button
              onClick={handleOpenCreate}
              className="new-invoice-btn"
              style={{
                padding: '10px 18px', borderRadius: '12px', fontSize: '13px', fontWeight: 700,
                border: 'none', backgroundColor: '#F9A619', color: '#212121', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap',
              }}
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M12 4.5v15m7.5-7.5h-15" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              New Invoice
            </button>
          </div>
        </div>

        {/* Search */}
        <div style={{ position: 'relative', marginBottom: '16px' }}>
          <svg style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}
            width="14" height="14" fill="none" stroke="#555" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <input
            type="text"
            placeholder="Search by title, client or invoice number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ ...inputStyle, padding: '10px 14px 10px 38px' }}
            onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
            onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
          />
        </div>

        {/* Tabs */}
        <div className="tabs-bar" style={{ display: 'flex', gap: '4px', marginBottom: '20px', borderBottom: '1px solid #1E1E1E' }}>
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className="tab-btn"
              style={{
                padding: '8px 16px', fontSize: '13px',
                fontWeight: activeTab === tab.key ? 700 : 400,
                color: activeTab === tab.key ? '#F9A619' : (tab.key === 'pending' && counts.pending > 0 ? '#F9A619' : '#555'),
                background: 'none', border: 'none', cursor: 'pointer',
                borderBottom: activeTab === tab.key ? '2px solid #F9A619' : '2px solid transparent',
                marginBottom: '-1px', transition: 'all 0.15s',
                display: 'flex', alignItems: 'center', gap: '6px',
                whiteSpace: 'nowrap', flexShrink: 0,
              }}
            >
              {tab.label}
              {counts[tab.key as keyof typeof counts] > 0 && (
                <span style={{
                  fontSize: '10px', fontWeight: 700,
                  backgroundColor: activeTab === tab.key ? 'rgba(249,166,25,0.15)' : (tab.key === 'pending' && counts.pending > 0 ? 'rgba(249,166,25,0.1)' : '#1E1E1E'),
                  color: activeTab === tab.key ? '#F9A619' : (tab.key === 'pending' && counts.pending > 0 ? '#F9A619' : '#555'),
                  padding: '1px 6px', borderRadius: '10px',
                }}>
                  {counts[tab.key as keyof typeof counts]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Invoice list */}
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
            <p style={{ fontSize: '15px', fontWeight: 700, color: '#fff', marginBottom: '6px' }}>
              {search ? 'No matching invoices' : activeTab === 'pending' ? 'No payments awaiting review' : 'No invoices yet'}
            </p>
            <p style={{ fontSize: '13px', color: '#555' }}>
              {search ? 'Try a different search.' : activeTab === 'pending' ? 'Client payment screenshots will appear here.' : 'Create your first invoice using the button above.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filtered.map((invoice) => {
              const statusCfg = STATUS_CONFIG[invoice.status] ?? STATUS_CONFIG['unpaid'];
              const paymentSubmitted = hasPaymentSubmitted(invoice);

              return (
                <div
                  key={invoice.id}
                  className="invoice-card"
                  style={{
                    backgroundColor: '#1A1A1A',
                    border: paymentSubmitted && invoice.status !== 'paid'
                      ? '1px solid rgba(249,166,25,0.25)'
                      : '1px solid #1E1E1E',
                    borderRadius: '16px', padding: '18px 20px',
                    transition: 'border-color 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = paymentSubmitted && invoice.status !== 'paid'
                      ? 'rgba(249,166,25,0.4)' : '#2A2A2A';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = paymentSubmitted && invoice.status !== 'paid'
                      ? 'rgba(249,166,25,0.25)' : '#1E1E1E';
                  }}
                >
                  <div className="invoice-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                    {/* Left: icon + details */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                      <div style={{
                        width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
                        backgroundColor: paymentSubmitted ? 'rgba(249,166,25,0.1)' : 'rgba(249,166,25,0.08)',
                        border: paymentSubmitted ? '1px solid rgba(249,166,25,0.3)' : '1px solid rgba(249,166,25,0.15)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px',
                      }}>🧾</div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                          <p style={{ fontSize: '14px', fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '240px' }}>{invoice.title}</p>
                          <span style={{ fontSize: '11px', color: '#444', whiteSpace: 'nowrap' }}>#{invoice.invoiceNumber}</span>
                          {paymentSubmitted && invoice.status !== 'paid' && (
                            <span style={{
                              fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '20px',
                              backgroundColor: 'rgba(249,166,25,0.1)', color: '#F9A619',
                              border: '1px solid rgba(249,166,25,0.2)',
                              display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap',
                            }}>
                              <span style={{ width: '5px', height: '5px', borderRadius: '50%', backgroundColor: '#F9A619', display: 'inline-block' }} />
                              Payment Submitted
                            </span>
                          )}
                          {paymentSubmitted && invoice.status === 'paid' && (
                            <span style={{
                              fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '20px',
                              backgroundColor: 'rgba(34,197,94,0.08)', color: '#22C55E',
                              border: '1px solid rgba(34,197,94,0.15)', whiteSpace: 'nowrap',
                            }}>
                              Screenshot on file
                            </span>
                          )}
                        </div>
                        <div className="invoice-meta" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          {invoice.clientName && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                              <div style={{
                                width: '18px', height: '18px', borderRadius: '5px',
                                backgroundColor: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '8px', fontWeight: 700, color: '#3B82F6',
                              }}>
                                {getInitials(invoice.clientName)}
                              </div>
                              <span style={{ fontSize: '11px', color: '#757575' }}>{invoice.clientName}</span>
                            </div>
                          )}
                          <span style={{ fontSize: '11px', color: '#444' }}>Due {formatDate(invoice.dueDate)}</span>
                          {invoice.paymentSubmittedAt && (
                            <span className="submitted-date" style={{ fontSize: '11px', color: '#555' }}>
                              Submitted {formatDate(invoice.paymentSubmittedAt)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: amount + controls */}
                    <div className="invoice-controls" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0, flexWrap: 'wrap' }}>
                      <p style={{ fontSize: '15px', fontWeight: 900, color: '#fff', whiteSpace: 'nowrap' }}>{formatCurrency(invoice.amount)}</p>

                      {invoice.paymentScreenshotUrl && (
                        <button
                          onClick={() => setScreenshotPreview({ url: invoice.paymentScreenshotUrl!, invoiceNumber: invoice.invoiceNumber })}
                          style={{
                            padding: '5px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: 600,
                            border: '1px solid rgba(249,166,25,0.3)', backgroundColor: 'rgba(249,166,25,0.08)',
                            color: '#F9A619', cursor: 'pointer', transition: 'all 0.15s',
                            display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(249,166,25,0.15)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'rgba(249,166,25,0.08)'; }}
                        >
                          <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          View Screenshot
                        </button>
                      )}

                      <div style={{ position: 'relative' }}>
                        <select
                          value={invoice.status}
                          onChange={(e) => handleStatusChange(invoice.id, e.target.value)}
                          disabled={updatingId === invoice.id}
                          style={{
                            padding: '4px 24px 4px 10px', borderRadius: '20px',
                            fontSize: '11px', fontWeight: 600,
                            backgroundColor: statusCfg.bg, color: statusCfg.color,
                            border: `1px solid ${statusCfg.border}`,
                            cursor: 'pointer', outline: 'none', appearance: 'none',
                            opacity: updatingId === invoice.id ? 0.5 : 1,
                          }}
                        >
                          <option value="unpaid">Unpaid</option>
                          <option value="paid">Paid</option>
                          <option value="overdue">Overdue</option>
                        </select>
                        <svg style={{ position: 'absolute', right: '7px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                          width="10" height="10" fill="none" stroke={statusCfg.color} strokeWidth="2" viewBox="0 0 24 24">
                          <path d="M19.5 8.25l-7.5 7.5-7.5-7.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>

                      <button
                        onClick={() => router.push(`/billing/${invoice.id}`)}
                        style={{
                          padding: '6px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 600,
                          border: '1px solid #272727', backgroundColor: 'transparent', color: '#757575',
                          cursor: 'pointer', transition: 'all 0.15s', whiteSpace: 'nowrap',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#222'; e.currentTarget.style.color = '#fff'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#757575'; }}
                      >
                        View →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Screenshot preview modal */}
      {screenshotPreview && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: '20px',
        }}
          onClick={() => setScreenshotPreview(null)}
        >
          <div style={{
            backgroundColor: '#1A1A1A', border: '1px solid #272727',
            borderRadius: '16px', overflow: 'hidden', maxWidth: '600px', width: '100%',
          }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #272727' }}>
              <p style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>
                Payment Screenshot — #{screenshotPreview.invoiceNumber}
              </p>
              <button
                onClick={() => setScreenshotPreview(null)}
                style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer' }}
              >
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            <img
              src={screenshotPreview.url}
              alt="Payment screenshot"
              style={{ width: '100%', maxHeight: '500px', objectFit: 'contain', display: 'block', backgroundColor: '#111' }}
            />
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      {showCreate && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          zIndex: 1000, padding: '40px 20px', overflowY: 'auto',
        }}>
          <div className="modal-card" style={{
            backgroundColor: '#1A1A1A', border: '1px solid #272727',
            borderRadius: '20px', padding: '32px', width: '100%', maxWidth: '620px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 900, color: '#fff' }}>Create Invoice</h2>
              <button onClick={() => setShowCreate(false)} style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer' }}>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label style={labelStyle}>Client *</label>
                <select
                  value={form.clientId}
                  onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                  style={{ ...inputStyle, appearance: 'none', color: form.clientId ? '#fff' : '#555' }}
                  onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                >
                  <option value="" disabled>Select a client...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} — {c.email}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Invoice Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Monthly Retainer - March 2026"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  style={inputStyle}
                  onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                />
              </div>

              <div>
                <label style={labelStyle}>Due Date *</label>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  style={{ ...inputStyle, colorScheme: 'dark' }}
                  onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                />
              </div>

              <div>
                <label style={labelStyle}>Line Items *</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {/* Desktop header row */}
                  <div className="line-items-header" style={{ display: 'grid', gridTemplateColumns: '1fr 60px 90px 90px 32px', gap: '8px' }}>
                    {['Description', 'Qty', 'Unit Price', 'Amount', ''].map((h, i) => (
                      <p key={i} style={{ fontSize: '10px', color: '#444', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px' }}>{h}</p>
                    ))}
                  </div>
                  {/* Desktop line item rows */}
                  {lineItems.map((item, index) => (
                    <div key={index} className="line-item-row" style={{ display: 'grid', gridTemplateColumns: '1fr 60px 90px 90px 32px', gap: '8px', alignItems: 'center' }}>
                      <input
                        type="text" placeholder="Description" value={item.description}
                        onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                        style={inputStyle}
                        onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                      />
                      <input
                        type="number" min="1" value={item.quantity}
                        onChange={(e) => updateLineItem(index, 'quantity', parseFloat(e.target.value) || 1)}
                        style={{ ...inputStyle, textAlign: 'center' }}
                        onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                      />
                      <input
                        type="number" min="0" placeholder="0.00" value={item.unitPrice || ''}
                        onChange={(e) => updateLineItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                        style={inputStyle}
                        onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                        onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                      />
                      <p style={{ fontSize: '13px', fontWeight: 600, color: '#F9A619', textAlign: 'right' }}>
                        {formatCurrency(item.amount)}
                      </p>
                      <button
                        onClick={() => removeLineItem(index)}
                        disabled={lineItems.length === 1}
                        style={{
                          width: '28px', height: '28px', borderRadius: '8px',
                          border: '1px solid #272727', backgroundColor: 'transparent',
                          color: lineItems.length === 1 ? '#333' : '#555',
                          cursor: lineItems.length === 1 ? 'not-allowed' : 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={addLineItem}
                    style={{
                      padding: '8px', borderRadius: '10px', fontSize: '12px', fontWeight: 600,
                      border: '1px dashed #272727', backgroundColor: 'transparent', color: '#555',
                      cursor: 'pointer', transition: 'all 0.15s',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#F9A619'; e.currentTarget.style.color = '#F9A619'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#272727'; e.currentTarget.style.color = '#555'; }}
                  >
                    + Add Line Item
                  </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #222' }}>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ fontSize: '11px', color: '#555', marginBottom: '2px' }}>Total</p>
                    <p style={{ fontSize: '22px', fontWeight: 900, color: '#F9A619' }}>{formatCurrency(totalAmount)}</p>
                  </div>
                </div>
              </div>

              <div>
                <label style={labelStyle}>
                  Notes{' '}
                  <span style={{ color: '#444', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span>
                </label>
                <textarea
                  placeholder="Any additional notes for the client..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={3}
                  style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
                  onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '8px' }}>
                <button
                  onClick={() => setShowCreate(false)}
                  style={{
                    padding: '10px 20px', borderRadius: '12px', fontSize: '13px', fontWeight: 600,
                    border: '1px solid #272727', backgroundColor: 'transparent', color: '#757575', cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateInvoice}
                  disabled={creating}
                  style={{
                    padding: '10px 24px', borderRadius: '12px', fontSize: '13px', fontWeight: 700,
                    border: 'none', backgroundColor: creating ? '#c47d0e' : '#F9A619',
                    color: '#212121', cursor: creating ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: '8px',
                  }}
                >
                  {creating ? 'Creating...' : 'Create Invoice'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        select option { background-color: #1A1A1A; color: #fff; }

        /* ── Tablet (≤768px) ── */
        @media (max-width: 768px) {
          .page-header { margin-bottom: 20px !important; }
          .invoice-card { padding: 14px 16px !important; }
          .modal-card { padding: 24px 20px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          /* Header — title row with button top-right, stats in 2x2 grid below */
          .page-header { position: relative !important; flex-direction: column !important; align-items: flex-start !important; margin-bottom: 18px !important; gap: 0 !important; margin-top: 10px !important; }
          .page-title { font-size: 25px !important; margin-bottom: 7px !important; padding-right: 110px !important; }
          .page-header p { letter-spacing: 0.10px !important; font-size: 14px !important; }
          .header-actions { width: 100% !important; flex-direction: column !important; align-items: flex-start !important; gap: 10px !important; margin-top: 25px !important; }

          /* Stats — clean 2x2 grid */
          .stats-row { width: 100% !important; display: grid !important; grid-template-columns: 1fr 1fr !important; gap: 8px !important; flex-wrap: unset !important; align-items: unset !important; }
          .stat-pill { flex: unset !important; padding: 12px 14px !important; border-radius: 12px !important; text-align: left !important; }
          .stat-pill p:first-child { font-size: 20px !important; margin-bottom: 2px !important; }
          .stat-pill p:last-child { font-size: 11px !important; letter-spacing: 0.9px !important; }

          /* New Invoice button — anchored top-right */
          .new-invoice-btn { position: absolute !important; top: 0 !important; right: 0 !important; width: auto !important; padding: 8px 7px !important; font-size: 13px !important; border-radius: 10px !important; justify-content: center !important; }

          /* Tabs — scrollable, hidden scrollbar */
          .tabs-bar { overflow-x: auto !important; overflow-y: visible !important; -webkit-overflow-scrolling: touch !important; scrollbar-width: none !important; gap: 0 !important; }
          .tabs-bar::-webkit-scrollbar { display: none !important; }
          .tab-btn { padding: 7px 10px !important; font-size: 12px !important; }

          /* Invoice cards */
          .invoice-card { padding: 12px 14px !important; border-radius: 14px !important; }
          .invoice-row { gap: 10px !important; }
          .invoice-controls { width: 100% !important; justify-content: flex-start !important; gap: 8px !important; margin-top: 4px !important; }
          .submitted-date { display: none !important; }

          /* Modal */
          .modal-card { padding: 20px 16px !important; border-radius: 16px !important; }

          /* Line items — collapse 5-col grid to stacked cards on phone */
          .line-items-header { display: none !important; }
          .line-item-row {
            grid-template-columns: 1fr 1fr !important;
            grid-template-rows: auto auto auto !important;
            gap: 6px !important;
            padding: 10px !important;
            background-color: #212121 !important;
            border-radius: 10px !important;
            border: 1px solid #2A2A2A !important;
          }
          .line-item-row input:first-child { grid-column: 1 / -1 !important; }
          .line-item-row button { justify-self: end !important; }
        }
      `}</style>
    </Layout>
  );
}