'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

interface Service {
  id: string;
  clientId: string;
  clientName: string;
  name: string;
  category: string;
  status: 'active' | 'paused' | 'cancelled';
  description: string;
  deliverables: string[];
  monthlyCost: number;
  startDate: string;
  nextBillingDate: string;
}

interface Client {
  id: string;
  name: string;
  email: string;
}

const STATUS_CONFIG = {
  active:    { label: 'Active',    color: '#22C55E', bg: 'rgba(34,197,94,0.1)',  border: 'rgba(34,197,94,0.2)'  },
  paused:    { label: 'Paused',    color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)' },
  cancelled: { label: 'Cancelled', color: '#EF4444', bg: 'rgba(239,68,68,0.1)',  border: 'rgba(239,68,68,0.2)'  },
};

const CATEGORY_OPTIONS = [
  { value: 'web-development',    label: 'Web Development',    icon: '🌐' },
  { value: 'mobile-development', label: 'Mobile Development', icon: '📱' },
  { value: 'seo',                label: 'SEO',                icon: '📈' },
  { value: 'ui-ux-design',       label: 'UI/UX Design',       icon: '🎨' },
  { value: 'maintenance',        label: 'Maintenance',        icon: '🔧' },
  { value: 'consulting',         label: 'Consulting',         icon: '💼' },
  { value: 'other',              label: 'Other',              icon: '⚡' },
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

function getCategoryIcon(category: string) {
  return CATEGORY_OPTIONS.find((c) => c.value === category)?.icon || '⚡';
}

function getCategoryLabel(category: string) {
  return CATEGORY_OPTIONS.find((c) => c.value === category)?.label || category;
}

export default function AdminServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [showEdit, setShowEdit] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [editForm, setEditForm] = useState({
    name: '', category: '', monthlyCost: '', description: '',
    startDate: '', nextBillingDate: '', deliverableInput: '',
  });
  const [editDeliverables, setEditDeliverables] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    clientId: '', name: '', category: 'web-development', description: '',
    monthlyCost: '', startDate: '', nextBillingDate: '', deliverableInput: '',
  });
  const [deliverables, setDeliverables] = useState<string[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [servicesRes, clientsRes] = await Promise.all([
          fetch('/api/admin/services'),
          fetch('/api/admin/clients'),
        ]);
        if (servicesRes.ok) {
          const data = await servicesRes.json();
          setServices(data.services || []);
        }
        if (clientsRes.ok) {
          const data = await clientsRes.json();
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

  const handleStatusChange = async (serviceId: string, newStatus: string) => {
    setUpdatingId(serviceId);
    try {
      const res = await fetch(`/api/admin/services/${serviceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setServices((prev) =>
          prev.map((s) => s.id === serviceId ? { ...s, status: newStatus as Service['status'] } : s)
        );
        toast.success('Status updated!');
      }
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleOpenEdit = (service: Service) => {
    setEditingService(service);
    setEditForm({
      name: service.name,
      category: service.category,
      monthlyCost: String(service.monthlyCost),
      description: service.description || '',
      startDate: service.startDate ? service.startDate.split('T')[0] : '',
      nextBillingDate: service.nextBillingDate ? service.nextBillingDate.split('T')[0] : '',
      deliverableInput: '',
    });
    setEditDeliverables(service.deliverables || []);
    setShowEdit(true);
  };

  const handleSaveEdit = async () => {
    if (!editingService) return;
    if (!editForm.name || !editForm.monthlyCost) {
      toast.error('Name and monthly cost are required');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/services/${editingService.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editForm.name,
          category: editForm.category,
          monthlyCost: parseFloat(editForm.monthlyCost),
          description: editForm.description,
          deliverables: editDeliverables,
          startDate: editForm.startDate ? new Date(editForm.startDate).toISOString() : editingService.startDate,
          nextBillingDate: editForm.nextBillingDate ? new Date(editForm.nextBillingDate).toISOString() : editingService.nextBillingDate,
        }),
      });
      if (res.ok) {
        setServices((prev) =>
          prev.map((s) => s.id === editingService.id ? {
            ...s,
            name: editForm.name,
            category: editForm.category,
            monthlyCost: parseFloat(editForm.monthlyCost),
            description: editForm.description,
            deliverables: editDeliverables,
            startDate: editForm.startDate ? new Date(editForm.startDate).toISOString() : s.startDate,
            nextBillingDate: editForm.nextBillingDate ? new Date(editForm.nextBillingDate).toISOString() : s.nextBillingDate,
          } : s)
        );
        toast.success('Service updated!');
        setShowEdit(false);
        setEditingService(null);
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to update service');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const addDeliverable = () => {
    if (form.deliverableInput.trim()) {
      setDeliverables([...deliverables, form.deliverableInput.trim()]);
      setForm({ ...form, deliverableInput: '' });
    }
  };

  const removeDeliverable = (index: number) => {
    setDeliverables(deliverables.filter((_, i) => i !== index));
  };

  const addEditDeliverable = () => {
    if (editForm.deliverableInput.trim()) {
      setEditDeliverables([...editDeliverables, editForm.deliverableInput.trim()]);
      setEditForm({ ...editForm, deliverableInput: '' });
    }
  };

  const removeEditDeliverable = (index: number) => {
    setEditDeliverables(editDeliverables.filter((_, i) => i !== index));
  };

  const handleCreateService = async () => {
    if (!form.clientId || !form.name || !form.category || !form.monthlyCost) {
      toast.error('Please fill in all required fields');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/admin/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: form.clientId, name: form.name, category: form.category,
          description: form.description, monthlyCost: parseFloat(form.monthlyCost),
          startDate: form.startDate || new Date().toISOString(),
          nextBillingDate: form.nextBillingDate || new Date().toISOString(),
          deliverables,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setServices((prev) => [data.service, ...prev]);
        setShowCreate(false);
        setForm({ clientId: '', name: '', category: 'web-development', description: '', monthlyCost: '', startDate: '', nextBillingDate: '', deliverableInput: '' });
        setDeliverables([]);
        toast.success('Service created!');
      } else {
        toast.error(data.error || 'Failed to create service');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setCreating(false);
    }
  };

  const filtered = services
    .filter((s) => filterStatus === 'all' || s.status === filterStatus)
    .filter((s) =>
      search === '' ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.clientName?.toLowerCase().includes(search.toLowerCase())
    );

  const counts = {
    all:       services.length,
    active:    services.filter((s) => s.status === 'active').length,
    paused:    services.filter((s) => s.status === 'paused').length,
    cancelled: services.filter((s) => s.status === 'cancelled').length,
  };

  const totalMRR = services
    .filter((s) => s.status === 'active')
    .reduce((sum, s) => sum + s.monthlyCost, 0);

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

  const TABS = [
    { key: 'all',       label: 'All'       },
    { key: 'active',    label: 'Active'    },
    { key: 'paused',    label: 'Paused'    },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <Layout>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>

        {/* ── Header ── */}
        <div className="page-header" style={{
          display: 'flex', alignItems: 'flex-start',
          justifyContent: 'space-between', marginBottom: '28px',
          flexWrap: 'wrap', gap: '12px',
        }}>
          <div>
            <h1 className="page-title" style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '4px' }}>Services</h1>
            <p className="page-subtitle" style={{ fontSize: '14px', color: '#555' }}>Manage client services and deliverables.</p>
          </div>

          <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {/* Stat pills — MRR gets an extra class for wider mobile treatment */}
            <div className="stats-row" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {[
                { label: 'Total',  value: String(counts.all),      color: '#fff',    cls: 'stat-pill' },
                { label: 'Active', value: String(counts.active),    color: '#22C55E', cls: 'stat-pill' },
                { label: 'MRR',    value: formatCurrency(totalMRR), color: '#F9A619', cls: 'stat-pill stat-pill-mrr' },
              ].map((stat) => (
                <div key={stat.label} className={stat.cls} style={{
                  backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
                  borderRadius: '12px', padding: '10px 16px', textAlign: 'center',
                }}>
                  <p style={{ fontSize: '18px', fontWeight: 900, color: stat.color }}>{stat.value}</p>
                  <p style={{ fontSize: '11px', color: '#555' }}>{stat.label}</p>
                </div>
              ))}
            </div>

            {/* Add Service button */}
            <button onClick={() => setShowCreate(true)} className="add-service-btn" style={{
              padding: '10px 18px', borderRadius: '12px', fontSize: '13px', fontWeight: 700,
              border: 'none', backgroundColor: '#F9A619', color: '#212121', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap',
            }}>
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M12 4.5v15m7.5-7.5h-15" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Add Service
            </button>
          </div>
        </div>

        {/* ── Search ── */}
        <div style={{ position: 'relative', marginBottom: '16px' }}>
          <svg style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}
            width="14" height="14" fill="none" stroke="#555" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <input type="text" placeholder="Search by service name or client..."
            value={search} onChange={(e) => setSearch(e.target.value)}
            style={{ ...inputStyle, padding: '10px 14px 10px 38px' }}
            onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
            onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
          />
        </div>

        {/* ── Tabs ── */}
        <div className="tabs-bar" style={{ display: 'flex', gap: '4px', marginBottom: '20px', borderBottom: '1px solid #1E1E1E' }}>
          {TABS.map((tab) => (
            <button key={tab.key} onClick={() => setFilterStatus(tab.key)} className="tab-btn"
              style={{
                padding: '8px 16px', fontSize: '13px',
                fontWeight: filterStatus === tab.key ? 700 : 400,
                color: filterStatus === tab.key ? '#F9A619' : '#555',
                background: 'none', border: 'none', cursor: 'pointer',
                borderBottom: filterStatus === tab.key ? '2px solid #F9A619' : '2px solid transparent',
                marginBottom: '-1px', transition: 'all 0.15s',
                display: 'flex', alignItems: 'center', gap: '6px',
                whiteSpace: 'nowrap', flexShrink: 0,
              }}
            >
              {tab.label}
              {counts[tab.key as keyof typeof counts] > 0 && (
                <span style={{
                  fontSize: '10px', fontWeight: 700,
                  backgroundColor: filterStatus === tab.key ? 'rgba(249,166,25,0.15)' : '#1E1E1E',
                  color: filterStatus === tab.key ? '#F9A619' : '#555',
                  padding: '1px 6px', borderRadius: '10px',
                }}>
                  {counts[tab.key as keyof typeof counts]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Services list ── */}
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
              {search ? 'No matching services' : 'No services yet'}
            </p>
            <p style={{ fontSize: '13px', color: '#555' }}>
              {search ? 'Try a different search.' : 'Add your first service using the button above.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filtered.map((service) => {
              const statusCfg = STATUS_CONFIG[service.status];
              return (
                <div key={service.id} className="service-card" style={{
                  backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
                  borderRadius: '16px', padding: '18px 20px',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px',
                  transition: 'border-color 0.15s',
                }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#2A2A2A'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#1E1E1E'; }}
                >
                  {/* Left: icon + name + meta */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                    <div style={{
                      width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
                      backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.15)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px',
                    }}>
                      {getCategoryIcon(service.category)}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p className="service-name" style={{ fontSize: '14px', fontWeight: 600, color: '#fff', marginBottom: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{service.name}</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <p style={{ fontSize: '11px', color: '#555' }}>{getCategoryLabel(service.category)}</p>
                        {service.clientName && (
                          <>
                            <span style={{ fontSize: '11px', color: '#333' }}>•</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', minWidth: 0 }}>
                              <div style={{
                                width: '16px', height: '16px', borderRadius: '4px', flexShrink: 0,
                                backgroundColor: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '8px', fontWeight: 700, color: '#3B82F6',
                              }}>
                                {getInitials(service.clientName)}
                              </div>
                              <span className="client-name-text" style={{ fontSize: '11px', color: '#757575', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{service.clientName}</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right controls — desktop */}
                  <div className="service-controls" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                    <p style={{ fontSize: '15px', fontWeight: 900, color: '#F9A619' }}>
                      {formatCurrency(service.monthlyCost)}<span style={{ fontSize: '11px', color: '#444', fontWeight: 400 }}>/mo</span>
                    </p>
                    <div style={{ position: 'relative' }}>
                      <select value={service.status}
                        onChange={(e) => handleStatusChange(service.id, e.target.value)}
                        disabled={updatingId === service.id}
                        style={{
                          padding: '4px 24px 4px 10px', borderRadius: '20px',
                          fontSize: '11px', fontWeight: 600,
                          backgroundColor: statusCfg.bg, color: statusCfg.color,
                          border: `1px solid ${statusCfg.border}`,
                          cursor: 'pointer', outline: 'none', appearance: 'none',
                          opacity: updatingId === service.id ? 0.5 : 1,
                        }}
                      >
                        <option value="active">Active</option>
                        <option value="paused">Paused</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <svg style={{ position: 'absolute', right: '7px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                        width="10" height="10" fill="none" stroke={statusCfg.color} strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M19.5 8.25l-7.5 7.5-7.5-7.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <button onClick={() => handleOpenEdit(service)} style={{
                      padding: '6px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 600,
                      border: '1px solid #272727', backgroundColor: 'transparent', color: '#757575',
                      cursor: 'pointer', transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: '4px',
                    }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#222'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#757575'; }}
                    >
                      <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Edit
                    </button>
                  </div>

                  {/* Mobile-only bottom controls */}
                  <div className="service-controls-mobile" style={{ display: 'none', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #1E1E1E', width: '100%' }}>
                    <p style={{ fontSize: '15px', fontWeight: 900, color: '#F9A619', whiteSpace: 'nowrap' }}>
                      {formatCurrency(service.monthlyCost)}<span style={{ fontSize: '11px', color: '#444', fontWeight: 400 }}>/mo</span>
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ position: 'relative' }}>
                        <select value={service.status}
                          onChange={(e) => handleStatusChange(service.id, e.target.value)}
                          disabled={updatingId === service.id}
                          style={{
                            padding: '5px 24px 5px 10px', borderRadius: '20px',
                            fontSize: '11px', fontWeight: 600,
                            backgroundColor: statusCfg.bg, color: statusCfg.color,
                            border: `1px solid ${statusCfg.border}`,
                            cursor: 'pointer', outline: 'none', appearance: 'none',
                            opacity: updatingId === service.id ? 0.5 : 1,
                          }}
                        >
                          <option value="active">Active</option>
                          <option value="paused">Paused</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        <svg style={{ position: 'absolute', right: '7px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                          width="10" height="10" fill="none" stroke={statusCfg.color} strokeWidth="2" viewBox="0 0 24 24">
                          <path d="M19.5 8.25l-7.5 7.5-7.5-7.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      <button onClick={() => handleOpenEdit(service)} style={{
                        padding: '5px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 600,
                        border: '1px solid #272727', backgroundColor: 'transparent', color: '#757575',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
                      }}>
                        <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Edit
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Edit Service Modal ── */}
      {showEdit && editingService && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          zIndex: 1000, padding: '40px 20px', overflowY: 'auto',
        }}>
          <div className="modal-card" style={{
            backgroundColor: '#1A1A1A', border: '1px solid #272727',
            borderRadius: '20px', padding: '32px', width: '100%', maxWidth: '560px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 900, color: '#fff', marginBottom: '2px' }}>Edit Service</h2>
                <p style={{ fontSize: '12px', color: '#555' }}>{editingService.clientName}</p>
              </div>
              <button onClick={() => setShowEdit(false)} style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer' }}>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={labelStyle}>Service Name *</label>
                <input type="text" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} style={inputStyle} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }} />
              </div>
              <div>
                <label style={labelStyle}>Category</label>
                <select value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })} style={{ ...inputStyle, appearance: 'none' }} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}>
                  {CATEGORY_OPTIONS.map((c) => (<option key={c.value} value={c.value}>{c.icon} {c.label}</option>))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Monthly Cost *</label>
                <input type="number" min="0" value={editForm.monthlyCost} onChange={(e) => setEditForm({ ...editForm, monthlyCost: e.target.value })} style={inputStyle} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }} />
              </div>
              <div className="dates-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Start Date</label>
                  <input type="date" value={editForm.startDate} onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })} style={{ ...inputStyle, colorScheme: 'dark' }} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }} />
                </div>
                <div>
                  <label style={labelStyle}>Next Billing</label>
                  <input type="date" value={editForm.nextBillingDate} onChange={(e) => setEditForm({ ...editForm, nextBillingDate: e.target.value })} style={{ ...inputStyle, colorScheme: 'dark' }} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Description</label>
                <textarea value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} rows={3} style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }} />
              </div>
              <div>
                <label style={labelStyle}>Deliverables</label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <input type="text" placeholder="Add a deliverable..." value={editForm.deliverableInput} onChange={(e) => setEditForm({ ...editForm, deliverableInput: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addEditDeliverable(); } }} style={{ ...inputStyle, flex: 1 }} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }} />
                  <button onClick={addEditDeliverable} style={{ padding: '9px 14px', borderRadius: '10px', fontSize: '13px', fontWeight: 600, border: '1px solid #272727', backgroundColor: 'transparent', color: '#F9A619', cursor: 'pointer', whiteSpace: 'nowrap' }}>+ Add</button>
                </div>
                {editDeliverables.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {editDeliverables.map((d, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: '#212121', borderRadius: '8px', border: '1px solid #272727' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <svg width="12" height="12" fill="none" stroke="#22C55E" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M4.5 12.75l6 6 9-13.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          <p style={{ fontSize: '13px', color: '#9E9E9E' }}>{d}</p>
                        </div>
                        <button onClick={() => removeEditDeliverable(i)} style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer', padding: '2px' }}>
                          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '8px' }}>
                <button onClick={() => setShowEdit(false)} style={{ padding: '10px 20px', borderRadius: '12px', fontSize: '13px', fontWeight: 600, border: '1px solid #272727', backgroundColor: 'transparent', color: '#757575', cursor: 'pointer' }}>Cancel</button>
                <button onClick={handleSaveEdit} disabled={saving} style={{ padding: '10px 24px', borderRadius: '12px', fontSize: '13px', fontWeight: 700, border: 'none', backgroundColor: saving ? '#c47d0e' : '#F9A619', color: '#212121', cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Create Service Modal ── */}
      {showCreate && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', zIndex: 1000, padding: '40px 20px', overflowY: 'auto' }}>
          <div className="modal-card" style={{ backgroundColor: '#1A1A1A', border: '1px solid #272727', borderRadius: '20px', padding: '32px', width: '100%', maxWidth: '560px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 900, color: '#fff' }}>Add Service</h2>
              <button onClick={() => setShowCreate(false)} style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer' }}>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={labelStyle}>Client *</label>
                <select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} style={{ ...inputStyle, appearance: 'none', color: form.clientId ? '#fff' : '#555' }} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}>
                  <option value="" disabled>Select a client...</option>
                  {clients.map((c) => (<option key={c.id} value={c.id}>{c.name} — {c.email}</option>))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Service Name *</label>
                <input type="text" placeholder="e.g. Website Redesign" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={inputStyle} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }} />
              </div>
              <div>
                <label style={labelStyle}>Category *</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={{ ...inputStyle, appearance: 'none' }} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}>
                  {CATEGORY_OPTIONS.map((c) => (<option key={c.value} value={c.value}>{c.icon} {c.label}</option>))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Monthly Cost *</label>
                <input type="number" min="0" placeholder="0.00" value={form.monthlyCost} onChange={(e) => setForm({ ...form, monthlyCost: e.target.value })} style={inputStyle} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }} />
              </div>
              <div className="dates-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Start Date</label>
                  <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} style={{ ...inputStyle, colorScheme: 'dark' }} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }} />
                </div>
                <div>
                  <label style={labelStyle}>Next Billing</label>
                  <input type="date" value={form.nextBillingDate} onChange={(e) => setForm({ ...form, nextBillingDate: e.target.value })} style={{ ...inputStyle, colorScheme: 'dark' }} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Description <span style={{ color: '#444', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
                <textarea placeholder="Brief description of the service..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }} />
              </div>
              <div>
                <label style={labelStyle}>Deliverables <span style={{ color: '#444', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <input type="text" placeholder="e.g. Monthly SEO report" value={form.deliverableInput} onChange={(e) => setForm({ ...form, deliverableInput: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addDeliverable(); } }} style={{ ...inputStyle, flex: 1 }} onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }} onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }} />
                  <button onClick={addDeliverable} style={{ padding: '9px 14px', borderRadius: '10px', fontSize: '13px', fontWeight: 600, border: '1px solid #272727', backgroundColor: 'transparent', color: '#F9A619', cursor: 'pointer', whiteSpace: 'nowrap' }}>+ Add</button>
                </div>
                {deliverables.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {deliverables.map((d, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: '#212121', borderRadius: '8px', border: '1px solid #272727' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <svg width="12" height="12" fill="none" stroke="#22C55E" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M4.5 12.75l6 6 9-13.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          <p style={{ fontSize: '13px', color: '#9E9E9E' }}>{d}</p>
                        </div>
                        <button onClick={() => removeDeliverable(i)} style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer', padding: '2px' }}>
                          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '8px' }}>
                <button onClick={() => setShowCreate(false)} style={{ padding: '10px 20px', borderRadius: '12px', fontSize: '13px', fontWeight: 600, border: '1px solid #272727', backgroundColor: 'transparent', color: '#757575', cursor: 'pointer' }}>Cancel</button>
                <button onClick={handleCreateService} disabled={creating} style={{ padding: '10px 24px', borderRadius: '12px', fontSize: '13px', fontWeight: 700, border: 'none', backgroundColor: creating ? '#c47d0e' : '#F9A619', color: '#212121', cursor: creating ? 'not-allowed' : 'pointer' }}>
                  {creating ? 'Creating...' : 'Add Service'}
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
          .page-header  { margin-bottom: 20px !important; }
          .service-card { padding: 14px 16px !important; }
          .modal-card   { padding: 24px 20px !important; }
          .service-name { max-width: 200px !important; }
          .tabs-bar     { gap: 0 !important; overflow-x: auto !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {

          /* Header — title + subtitle on left, button pinned top-right */
          .page-header {
            position: relative !important;
            padding-right: 110px !important;
            margin-bottom: 23px !important;
            margin-top: 12px !important;
          }
          .page-title    { font-size: 22px !important; margin-bottom: 4px !important; }
          .page-subtitle { font-size: 13px !important; letter-spacing: 0.60px !important; }

          /* header-actions row sits below the title block */
          .header-actions { width: 100% !important; margin-top: 12px !important; }

          /* Stats row: all three pills side by side, no wrapping */
          .stats-row {
            flex: 1 !important;
            display: flex !important;
            align-items: center !important;
            gap: 7px !important;
            flex-wrap: nowrap !important;
          }

          /* Total + Active — equal flex, compact padding */
          .stat-pill {
            flex: 1 !important;
            min-width: 0 !important;
            padding: 10px 5px !important;
            border-radius: 10px !important;
            text-align: center !important;
          }
          .stat-pill p:first-child { font-size: 16px !important; }
          .stat-pill p:last-child  { font-size: 11px !important; }

          /* MRR — wider flex share + smaller value font so "$300.00" fits */
          .stat-pill-mrr {
            flex: 1.9 !important;
            padding: 10px 5px !important;
          }
          .stat-pill-mrr p:first-child { font-size: 15px !important; }

          /* Add Service — compact, absolute top-right */
          .add-service-btn {
            padding: 8px 9px !important;
            font-size: 13px !important;
            border-radius: 8px !important;
            gap: 4px !important;
            position: absolute !important;
            top: 0 !important;
            right: 0 !important;
          }

          /* Tabs */
          .tabs-bar { overflow-x: auto !important; overflow-y: visible !important; -webkit-overflow-scrolling: touch !important; scrollbar-width: none !important; gap: 0 !important; margin-bottom: 16px !important; }
          .tabs-bar::-webkit-scrollbar { display: none !important; }
          .tab-btn { padding: 7px 12px !important; font-size: 12px !important; }

          /* Service cards */
          .service-card            { padding: 12px 14px !important; border-radius: 14px !important; flex-wrap: wrap !important; }
          .service-controls        { display: none !important; }
          .service-controls-mobile { display: flex !important; }
          .service-name            { font-size: 13px !important; max-width: 160px !important; }
          .client-name-text        { max-width: 90px !important; }

          /* Modals */
          .modal-card { padding: 20px 16px !important; border-radius: 16px !important; }
          .dates-grid { grid-template-columns: 1fr !important; gap: 16px !important; }
        }
      `}</style>
    </Layout>
  );
}