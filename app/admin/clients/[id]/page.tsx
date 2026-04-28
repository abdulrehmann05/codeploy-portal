'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface Client {
  id: string;
  name: string;
  email: string;
  company: string | null;
  status: 'active' | 'inactive';
  role: string;
  createdAt: string;
  lastLoginAt: string | null;
}

interface Service {
  id: string;
  name: string;
  category: string;
  status: 'active' | 'paused' | 'cancelled';
  monthlyCost: number;
  startDate: string;
}

interface Request {
  id: string;
  title: string;
  status: string;
  priority: string;
  createdAt: string;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  title: string;
  amount: number;
  status: 'paid' | 'unpaid' | 'overdue';
  dueDate: string;
  createdAt: string;
}

const CATEGORY_ICONS: Record<string, string> = {
  'web-development': '🌐',
  'mobile-development': '📱',
  'seo': '📈',
  'ui-ux-design': '🎨',
  'maintenance': '🔧',
  'consulting': '💼',
  'other': '⚡',
};

const REQUEST_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  submitted: { label: 'Submitted', color: '#3B82F6', bg: 'rgba(59,130,246,0.1)', border: 'rgba(59,130,246,0.2)' },
  'in-review': { label: 'In Review', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)' },
  'in-progress': { label: 'In Progress', color: '#F9A619', bg: 'rgba(249,166,25,0.1)', border: 'rgba(249,166,25,0.2)' },
  completed: { label: 'Completed', color: '#22C55E', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.2)' },
  cancelled: { label: 'Cancelled', color: '#EF4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)' },
};

const INVOICE_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  paid: { label: 'Paid', color: '#22C55E', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.2)' },
  unpaid: { label: 'Unpaid', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)' },
  overdue: { label: 'Overdue', color: '#EF4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)' },
};

const SERVICE_STATUS_CONFIG: Record<string, { color: string; bg: string; border: string }> = {
  active: { color: '#22C55E', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.2)' },
  paused: { color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)' },
  cancelled: { color: '#EF4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)' },
};

function formatDate(dateStr: string | null) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function AdminClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [client, setClient] = useState<Client | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'services' | 'requests' | 'invoices'>('overview');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    const fetchClient = async () => {
      try {
        const res = await fetch(`/api/admin/clients/${id}`);
        if (res.ok) {
          const data = await res.json();
          setClient(data.client);
          setServices(data.services || []);
          setRequests(data.requests || []);
          setInvoices(data.invoices || []);
        } else {
          router.push('/admin/clients');
        }
      } catch {
        router.push('/admin/clients');
      } finally {
        setLoading(false);
      }
    };
    fetchClient();
  }, [id, router]);

  const handleToggleStatus = async () => {
    if (!client) return;
    const newStatus = client.status === 'active' ? 'inactive' : 'active';
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/admin/clients/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setClient({ ...client, status: newStatus });
        toast.success(`Client ${newStatus === 'active' ? 'activated' : 'deactivated'}`);
      } else {
        toast.error('Failed to update status');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const totalMRR = services
    .filter((s) => s.status === 'active')
    .reduce((sum, s) => sum + s.monthlyCost, 0);

  const totalRevenue = invoices
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + i.amount, 0);

  const openRequests = requests.filter((r) => r.status !== 'completed' && r.status !== 'cancelled').length;
  const overdueInvoices = invoices.filter((i) => i.status === 'overdue').length;

  const TABS = [
    { key: 'overview', label: 'Overview' },
    { key: 'services', label: `Services (${services.length})` },
    { key: 'requests', label: `Requests (${requests.length})` },
    { key: 'invoices', label: `Invoices (${invoices.length})` },
  ];

  if (loading) {
    return (
      <Layout>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '400px' }}>
          <svg style={{ animation: 'spin 1s linear infinite' }} width="24" height="24" fill="none" viewBox="0 0 24 24">
            <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
            <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        </div>
      </Layout>
    );
  }

  if (!client) return null;

  return (
    <Layout>
      <div style={{ maxWidth: '960px', margin: '0 auto' }}>

        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
          <Link href="/admin/clients" style={{ fontSize: '13px', color: '#555', textDecoration: 'none', transition: 'color 0.15s', flexShrink: 0 }}
            onMouseEnter={(e) => { e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = '#555'; }}
          >
            Clients
          </Link>
          <svg width="12" height="12" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path d="M8.25 4.5l7.5 7.5-7.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: '13px', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{client.name}</span>
        </div>

        {/* Client header */}
        <div className="client-header-card" style={{
          backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
          borderRadius: '20px', padding: '28px', marginBottom: '20px',
        }}>
          <div className="client-header-top" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: 0 }}>
              <div className="client-avatar" style={{
                width: '56px', height: '56px', borderRadius: '16px', flexShrink: 0,
                backgroundColor: 'rgba(249,166,25,0.1)', border: '1px solid rgba(249,166,25,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '18px', fontWeight: 900, color: '#F9A619',
              }}>
                {getInitials(client.name)}
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="client-name-row" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px', flexWrap: 'wrap' }}>
                  <h1 className="client-name" style={{ fontSize: '22px', fontWeight: 900, color: '#fff' }}>{client.name}</h1>
                  <span style={{
                    fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px',
                    backgroundColor: client.status === 'active' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                    color: client.status === 'active' ? '#22C55E' : '#EF4444',
                    border: `1px solid ${client.status === 'active' ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`,
                    whiteSpace: 'nowrap',
                  }}>
                    {client.status === 'active' ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="client-email" style={{ fontSize: '13px', color: '#555', marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{client.email}</p>
                {client.company && <p style={{ fontSize: '13px', color: '#444' }}>{client.company}</p>}
              </div>
            </div>

            <div className="client-actions">
              <button
                onClick={handleToggleStatus}
                disabled={updatingStatus}
                style={{
                  padding: '9px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 600,
                  border: `1px solid ${client.status === 'active' ? 'rgba(239,68,68,0.3)' : 'rgba(34,197,94,0.3)'}`,
                  backgroundColor: client.status === 'active' ? 'rgba(239,68,68,0.05)' : 'rgba(34,197,94,0.05)',
                  color: client.status === 'active' ? '#EF4444' : '#22C55E',
                  cursor: updatingStatus ? 'not-allowed' : 'pointer',
                  opacity: updatingStatus ? 0.6 : 1,
                  transition: 'all 0.15s',
                  whiteSpace: 'nowrap',
                }}
              >
                {client.status === 'active' ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>

          {/* Stats row */}
          <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px', marginTop: '24px' }}>
            {[
              { label: 'Monthly Revenue', value: formatCurrency(totalMRR), color: '#F9A619' },
              { label: 'Total Paid', value: formatCurrency(totalRevenue), color: '#22C55E' },
              { label: 'Active Services', value: String(services.filter(s => s.status === 'active').length), color: '#fff' },
              { label: 'Open Requests', value: String(openRequests), color: '#3B82F6' },
              { label: 'Overdue Invoices', value: String(overdueInvoices), color: overdueInvoices > 0 ? '#EF4444' : '#555' },
              { label: 'Client Since', value: formatDate(client.createdAt), color: '#fff' },
            ].map((stat) => (
              <div key={stat.label} className="stat-card" style={{
                backgroundColor: '#212121', borderRadius: '12px',
                padding: '14px', border: '1px solid #272727',
              }}>
                <p className="stat-value" style={{ fontSize: '16px', fontWeight: 900, color: stat.color, marginBottom: '4px' }}>{stat.value}</p>
                <p className="stat-label" style={{ fontSize: '11px', color: '#555' }}>{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs-row" style={{ display: 'flex', gap: '4px', marginBottom: '20px', borderBottom: '1px solid #1E1E1E' }}>
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className="tab-btn"
              style={{
                padding: '8px 16px', fontSize: '13px',
                fontWeight: activeTab === tab.key ? 700 : 400,
                color: activeTab === tab.key ? '#F9A619' : '#555',
                background: 'none', border: 'none', cursor: 'pointer',
                borderBottom: activeTab === tab.key ? '2px solid #F9A619' : '2px solid transparent',
                marginBottom: '-1px', transition: 'all 0.15s',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Recent Services */}
            <div style={{ backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px', overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #1E1E1E', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>Services</h2>
                <button onClick={() => setActiveTab('services')} style={{ fontSize: '12px', color: '#F9A619', background: 'none', border: 'none', cursor: 'pointer' }}>View all →</button>
              </div>
              {services.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center' }}>
                  <p style={{ fontSize: '13px', color: '#444' }}>No services yet</p>
                </div>
              ) : (
                services.slice(0, 3).map((service, i) => {
                  const svcCfg = SERVICE_STATUS_CONFIG[service.status];
                  return (
                    <div key={service.id} className="overview-row" style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '14px 20px', gap: '12px',
                      borderBottom: i < Math.min(services.length, 3) - 1 ? '1px solid #1E1E1E' : 'none',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                        <span style={{ fontSize: '16px', flexShrink: 0 }}>{CATEGORY_ICONS[service.category] || '⚡'}</span>
                        <p style={{ fontSize: '13px', fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{service.name}</p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                        <p style={{ fontSize: '13px', fontWeight: 700, color: '#F9A619', whiteSpace: 'nowrap' }}>{formatCurrency(service.monthlyCost)}/mo</p>
                        <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '20px', backgroundColor: svcCfg.bg, color: svcCfg.color, border: `1px solid ${svcCfg.border}`, whiteSpace: 'nowrap' }}>
                          {service.status}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Recent Requests */}
            <div style={{ backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px', overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #1E1E1E', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>Recent Requests</h2>
                <button onClick={() => setActiveTab('requests')} style={{ fontSize: '12px', color: '#F9A619', background: 'none', border: 'none', cursor: 'pointer' }}>View all →</button>
              </div>
              {requests.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center' }}>
                  <p style={{ fontSize: '13px', color: '#444' }}>No requests yet</p>
                </div>
              ) : (
                requests.slice(0, 3).map((req, i) => {
                  const reqCfg = REQUEST_STATUS_CONFIG[req.status] || REQUEST_STATUS_CONFIG.submitted;
                  return (
                    <div key={req.id} className="overview-row" style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '14px 20px', gap: '12px',
                      borderBottom: i < Math.min(requests.length, 3) - 1 ? '1px solid #1E1E1E' : 'none',
                      cursor: 'pointer',
                    }}
                      onClick={() => router.push(`/requests/${req.id}`)}
                    >
                      <p style={{ fontSize: '13px', fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, minWidth: 0 }}>{req.title}</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                        <p className="row-date" style={{ fontSize: '11px', color: '#555', whiteSpace: 'nowrap' }}>{formatDate(req.createdAt)}</p>
                        <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '20px', backgroundColor: reqCfg.bg, color: reqCfg.color, border: `1px solid ${reqCfg.border}`, whiteSpace: 'nowrap' }}>
                          {reqCfg.label}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Recent Invoices — matches billing page UI exactly */}
            <div style={{ backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px', overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #1E1E1E', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>Recent Invoices</h2>
                <button onClick={() => setActiveTab('invoices')} style={{ fontSize: '12px', color: '#F9A619', background: 'none', border: 'none', cursor: 'pointer' }}>View all →</button>
              </div>
              {invoices.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center' }}>
                  <p style={{ fontSize: '13px', color: '#444' }}>No invoices yet</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                  {invoices.slice(0, 3).map((invoice, i) => {
                    const invCfg = INVOICE_STATUS_CONFIG[invoice.status];
                    return (
                      <div
                        key={invoice.id}
                        className="invoice-overview-row"
                        onClick={() => router.push(`/billing/${invoice.id}`)}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          gap: '16px', padding: '18px 20px',
                          borderBottom: i < Math.min(invoices.length, 3) - 1 ? '1px solid #1E1E1E' : 'none',
                          cursor: 'pointer', transition: 'background-color 0.15s',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        {/* Left: icon + info */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: 0 }}>
                          <div style={{
                            width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
                            backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.15)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px',
                          }}>
                            🧾
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                              <p style={{ fontSize: '14px', fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {invoice.title}
                              </p>
                              <span className="inv-number" style={{ fontSize: '11px', color: '#444', whiteSpace: 'nowrap', flexShrink: 0 }}>
                                #{invoice.invoiceNumber}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span style={{ fontSize: '11px', color: '#555' }}>Due {formatDate(invoice.dueDate)}</span>
                              <span className="inv-issued" style={{ fontSize: '11px', color: '#444' }}>Issued {formatDate(invoice.createdAt)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Right: amount + status + arrow */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                          <p style={{ fontSize: '16px', fontWeight: 900, color: '#fff', whiteSpace: 'nowrap' }}>
                            {formatCurrency(invoice.amount)}
                          </p>
                          <span style={{
                            fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px',
                            backgroundColor: invCfg.bg, color: invCfg.color,
                            border: `1px solid ${invCfg.border}`, whiteSpace: 'nowrap',
                          }}>
                            {invCfg.label}
                          </span>
                          <svg className="inv-arrow" width="14" height="14" fill="none" stroke="#333" strokeWidth="2" viewBox="0 0 24 24">
                            <path d="M8.25 4.5l7.5 7.5-7.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SERVICES TAB */}
        {activeTab === 'services' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {services.length === 0 ? (
              <div style={{ backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px', padding: '48px', textAlign: 'center' }}>
                <p style={{ fontSize: '15px', fontWeight: 700, color: '#fff', marginBottom: '6px' }}>No services yet</p>
                <p style={{ fontSize: '13px', color: '#555' }}>Add a service from the Services page.</p>
              </div>
            ) : services.map((service) => {
              const svcCfg = SERVICE_STATUS_CONFIG[service.status];
              return (
                <div key={service.id} className="tab-row" style={{
                  backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px',
                  padding: '18px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                    <div style={{
                      width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
                      backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.15)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px',
                    }}>
                      {CATEGORY_ICONS[service.category] || '⚡'}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: '14px', fontWeight: 600, color: '#fff', marginBottom: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{service.name}</p>
                      <p className="row-date" style={{ fontSize: '11px', color: '#555' }}>Since {formatDate(service.startDate)}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                    <p style={{ fontSize: '15px', fontWeight: 900, color: '#F9A619', whiteSpace: 'nowrap' }}>{formatCurrency(service.monthlyCost)}<span style={{ fontSize: '11px', color: '#444', fontWeight: 400 }}>/mo</span></p>
                    <span style={{ fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px', backgroundColor: svcCfg.bg, color: svcCfg.color, border: `1px solid ${svcCfg.border}`, whiteSpace: 'nowrap' }}>
                      {service.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* REQUESTS TAB */}
        {activeTab === 'requests' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {requests.length === 0 ? (
              <div style={{ backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px', padding: '48px', textAlign: 'center' }}>
                <p style={{ fontSize: '15px', fontWeight: 700, color: '#fff', marginBottom: '6px' }}>No requests yet</p>
                <p style={{ fontSize: '13px', color: '#555' }}>This client hasn't submitted any requests.</p>
              </div>
            ) : requests.map((req) => {
              const reqCfg = REQUEST_STATUS_CONFIG[req.status] || REQUEST_STATUS_CONFIG.submitted;
              return (
                <div key={req.id}
                  onClick={() => router.push(`/requests/${req.id}`)}
                  className="tab-row"
                  style={{
                    backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px',
                    padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    gap: '16px', cursor: 'pointer', transition: 'border-color 0.15s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#2A2A2A'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#1E1E1E'; }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <p style={{ fontSize: '14px', fontWeight: 600, color: '#fff', marginBottom: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{req.title}</p>
                    <p className="row-date" style={{ fontSize: '11px', color: '#555' }}>{formatDate(req.createdAt)}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                    <span style={{ fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px', backgroundColor: reqCfg.bg, color: reqCfg.color, border: `1px solid ${reqCfg.border}`, whiteSpace: 'nowrap' }}>
                      {reqCfg.label}
                    </span>
                    <svg className="row-arrow" width="14" height="14" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24">
                      <path d="M8.25 4.5l7.5 7.5-7.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* INVOICES TAB */}
        {activeTab === 'invoices' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {invoices.length === 0 ? (
              <div style={{ backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px', padding: '48px', textAlign: 'center' }}>
                <p style={{ fontSize: '15px', fontWeight: 700, color: '#fff', marginBottom: '6px' }}>No invoices yet</p>
                <p style={{ fontSize: '13px', color: '#555' }}>No invoices have been created for this client.</p>
              </div>
            ) : invoices.map((invoice) => {
              const invCfg = INVOICE_STATUS_CONFIG[invoice.status];
              return (
                <div key={invoice.id}
                  onClick={() => router.push(`/billing/${invoice.id}`)}
                  className="tab-row"
                  style={{
                    backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px',
                    padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    gap: '14px', cursor: 'pointer', transition: 'border-color 0.15s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#2A2A2A'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#1E1E1E'; }}
                >
                  <div style={{
                    width: '38px', height: '38px', borderRadius: '10px', flexShrink: 0,
                    backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.15)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px',
                  }}>
                    🧾
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                      <p style={{ fontSize: '14px', fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{invoice.title}</p>
                      <span style={{ fontSize: '11px', color: '#444', whiteSpace: 'nowrap', flexShrink: 0 }}>#{invoice.invoiceNumber}</span>
                    </div>
                    <p className="row-date" style={{ fontSize: '11px', color: '#555' }}>Due {formatDate(invoice.dueDate)}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                    <p style={{ fontSize: '15px', fontWeight: 900, color: '#fff', whiteSpace: 'nowrap' }}>{formatCurrency(invoice.amount)}</p>
                    <span style={{ fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px', backgroundColor: invCfg.bg, color: invCfg.color, border: `1px solid ${invCfg.border}`, whiteSpace: 'nowrap' }}>
                      {invCfg.label}
                    </span>
                    <svg className="row-arrow" width="14" height="14" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24">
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

        /* ── Tablet (≤768px) ── */
        @media (max-width: 768px) {
          .client-header-card { padding: 20px !important; margin-bottom: 16px !important; }
          .stats-grid { grid-template-columns: repeat(3, 1fr) !important; gap: 10px !important; margin-top: 20px !important; }
          .stat-card { padding: 12px !important; }
          .stat-value { font-size: 14px !important; }
          .tab-row { padding: 14px 16px !important; gap: 12px !important; }
          .overview-row { padding: 12px 16px !important; }
          .invoice-overview-row { padding: 12px 14px !important; gap: 10px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          .client-header-card { padding: 16px !important; border-radius: 16px !important; }
          .client-header-top {
            flex-direction: row !important;
            align-items: flex-start !important;
            gap: 10px !important;
          }
          .client-avatar {
            margin-top: 4px !important;
            width: 42px !important;
            height: 42px !important;
            border-radius: 11px !important;
            align-self: flex-start !important;
          }
          .client-name { font-size: 16px !important; }
          .client-name-row { margin-top: 10px !important; margin-bottom: 9px !important; }
          .client-email { font-size: 11px !important; margin-top: 4px !important; }
          .client-actions { flex-shrink: 0 !important; }
          .client-actions button {
            padding: 9px 9px !important;
            font-size: 12px !important;
            border-radius: 9px !important;
          }

          .stats-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 10px !important;
            margin-top: 16px !important;
          }
          .stat-card { padding: 14px !important; border-radius: 12px !important; }
          .stat-value { font-size: 16px !important; margin-bottom: 4px !important; }
          .stat-label { font-size: 11px !important; }

          .tabs-row {
            overflow-x: auto !important;
            overflow-y: visible !important;
            -webkit-overflow-scrolling: touch !important;
            scrollbar-width: none !important;
            gap: 0 !important;
            margin-bottom: 16px !important;
            -webkit-mask-image: linear-gradient(to right, black 80%, transparent 100%) !important;
            mask-image: linear-gradient(to right, black 80%, transparent 100%) !important;
          }
          .tabs-row::-webkit-scrollbar { display: none !important; }
          .tab-btn { padding: 7px 12px !important; font-size: 12px !important; flex-shrink: 0 !important; }

          .tab-row { padding: 12px 14px !important; gap: 10px !important; border-radius: 14px !important; }
          .overview-row { padding: 11px 14px !important; gap: 10px !important; }
          .row-date { display: none !important; }
          .row-arrow { display: none !important; }

          /* Recent Invoices overview — mobile */
          .invoice-overview-row { padding: 12px 14px !important; gap: 10px !important; }
          .inv-number { display: none !important; }
          .inv-issued { display: none !important; }
          .inv-arrow { display: none !important; }
        }
      `}</style>
    </Layout>
  );
}