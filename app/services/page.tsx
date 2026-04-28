'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

interface Service {
  id: string;
  name: string;
  category: string;
  status: 'active' | 'paused' | 'cancelled';
  description: string;
  deliverables: string[];
  monthlyCost: number;
  startDate: string;
  nextBillingDate: string;
}

const STATUS_CONFIG = {
  active: { label: 'Active', color: '#22C55E', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.2)' },
  paused: { label: 'Paused', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)' },
  cancelled: { label: 'Cancelled', color: '#EF4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)' },
};

const CATEGORY_CONFIG: Record<string, { label: string; icon: string }> = {
  'web-development': { label: 'Web Development', icon: '🌐' },
  'mobile-development': { label: 'Mobile Development', icon: '📱' },
  'seo': { label: 'SEO', icon: '📈' },
  'ui-ux-design': { label: 'UI/UX Design', icon: '🎨' },
  'maintenance': { label: 'Maintenance', icon: '🔧' },
  'consulting': { label: 'Consulting', icon: '💼' },
  'other': { label: 'Other', icon: '⚡' },
};

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Plan change request modal state
  const [showChangeModal, setShowChangeModal] = useState(false);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [changeType, setChangeType] = useState<'upgrade' | 'downgrade' | 'cancel' | 'other'>('upgrade');
  const [changeDescription, setChangeDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await fetch('/api/services');
        if (res.ok) {
          const data = await res.json();
          setServices(data.services || []);
        }
      } catch {
        console.error('Failed to fetch services');
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, []);

  const handleOpenChangeModal = (service: Service, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedService(service);
    setChangeType('upgrade');
    setChangeDescription('');
    setShowChangeModal(true);
  };

  const handleSubmitChange = async () => {
    if (!changeDescription.trim()) {
      toast.error('Please describe what you need');
      return;
    }
    if (!selectedService) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${changeType.charAt(0).toUpperCase() + changeType.slice(1)} Request — ${selectedService.name}`,
          description: changeDescription.trim(),
          serviceName: selectedService.name,
          serviceId: selectedService.id,
          type: 'plan-change',
          changeType,
          priority: 'medium',
        }),
      });
      if (res.ok) {
        toast.success('Request submitted! The Codeploy team will review it shortly.');
        setShowChangeModal(false);
        setChangeDescription('');
        setSelectedService(null);
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to submit request');
      }
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeServices = services.filter((s) => s.status === 'active');
  const totalMonthlyCost = activeServices.reduce((sum, s) => sum + s.monthlyCost, 0);

  return (
    <Layout>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '28px' }} className="page-header">
          <h1 className="page-title" style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '4px' }}>
            My Services
          </h1>
          <p className="page-subtitle" style={{ fontSize: '14px', color: '#555' }}>Your active services and deliverables from Codeploy.</p>
        </div>

        {/* Summary cards */}
        <div className="summary-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '28px' }}>
          {[
            { label: 'Active Services', value: String(activeServices.length), color: '#22C55E', icon: '✅' },
            { label: 'Monthly Total', value: formatCurrency(totalMonthlyCost), color: '#F9A619', icon: '💰' },
            { label: 'Total Services', value: String(services.length), color: '#fff', icon: '📦' },
          ].map((stat) => (
            <div key={stat.label} className="summary-card" style={{
              backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
              borderRadius: '16px', padding: '20px',
            }}>
              <div className="summary-icon" style={{ fontSize: '22px', marginBottom: '8px' }}>{stat.icon}</div>
              <p className="summary-value" style={{ fontSize: '20px', fontWeight: 900, color: stat.color, marginBottom: '4px' }}>{stat.value}</p>
              <p className="summary-label" style={{ fontSize: '12px', color: '#555' }}>{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Services list */}
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '300px' }}>
            <svg style={{ animation: 'spin 1s linear infinite' }} width="24" height="24" fill="none" viewBox="0 0 24 24">
              <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
              <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        ) : services.length === 0 ? (
          <div style={{
            backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
            borderRadius: '20px', padding: '60px 24px', textAlign: 'center',
          }}>
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>📦</div>
            <p style={{ fontSize: '15px', fontWeight: 700, color: '#fff', marginBottom: '6px' }}>No services yet</p>
            <p style={{ fontSize: '13px', color: '#555' }}>Your active services will appear here once set up by the Codeploy team.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {services.map((service) => {
              const statusCfg = STATUS_CONFIG[service.status];
              const categoryCfg = CATEGORY_CONFIG[service.category] || { label: service.category, icon: '⚡' };
              const isExpanded = expandedId === service.id;

              return (
                <div
                  key={service.id}
                  style={{
                    backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
                    borderRadius: '16px', overflow: 'hidden',
                    transition: 'border-color 0.15s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#2A2A2A'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#1E1E1E'; }}
                >
                  {/* Service header row */}
                  <div
                    className="service-header-row"
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '20px 24px', cursor: 'pointer', gap: '16px',
                    }}
                    onClick={() => setExpandedId(isExpanded ? null : service.id)}
                  >
                    {/* Left: icon + name + category */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: 0 }}>
                      <div className="service-icon" style={{
                        width: '44px', height: '44px', borderRadius: '12px', flexShrink: 0,
                        backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.15)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px',
                      }}>
                        {categoryCfg.icon}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p className="service-name" style={{ fontSize: '15px', fontWeight: 700, color: '#fff', marginBottom: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{service.name}</p>
                        <p style={{ fontSize: '12px', color: '#555' }}>{categoryCfg.label}</p>
                      </div>
                    </div>

                    {/* Right: price + status + chevron */}
                    <div className="service-header-right" style={{ display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
                      <div style={{ textAlign: 'right' }}>
                        <p className="service-price" style={{ fontSize: '16px', fontWeight: 900, color: '#F9A619' }}>{formatCurrency(service.monthlyCost)}</p>
                        <p className="service-per-month" style={{ fontSize: '11px', color: '#444' }}>/ month</p>
                      </div>
                      <span className="service-status-badge" style={{
                        fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px',
                        backgroundColor: statusCfg.bg, color: statusCfg.color, border: `1px solid ${statusCfg.border}`,
                        whiteSpace: 'nowrap',
                      }}>
                        {statusCfg.label}
                      </span>
                      <svg
                        className="service-chevron"
                        style={{ transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', flexShrink: 0 }}
                        width="14" height="14" fill="none" stroke="#555" strokeWidth="2" viewBox="0 0 24 24"
                      >
                        <path d="M19.5 8.25l-7.5 7.5-7.5-7.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  </div>

                  {/* Expanded details */}
                  {isExpanded && (
                    <div className="service-expanded" style={{ padding: '0 24px 24px', borderTop: '1px solid #1E1E1E' }}>
                      <div style={{ paddingTop: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

                        {/* Description */}
                        {service.description && (
                          <div>
                            <p style={{ fontSize: '11px', fontWeight: 700, color: '#444', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>Description</p>
                            <p style={{ fontSize: '13px', color: '#9E9E9E', lineHeight: 1.7 }}>{service.description}</p>
                          </div>
                        )}

                        {/* Deliverables */}
                        {service.deliverables && service.deliverables.length > 0 && (
                          <div>
                            <p style={{ fontSize: '11px', fontWeight: 700, color: '#444', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>Deliverables</p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              {service.deliverables.map((d, i) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <div style={{
                                    width: '18px', height: '18px', borderRadius: '50%', flexShrink: 0,
                                    backgroundColor: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  }}>
                                    <svg width="10" height="10" fill="none" stroke="#22C55E" strokeWidth="2.5" viewBox="0 0 24 24">
                                      <path d="M4.5 12.75l6 6 9-13.5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                  </div>
                                  <p style={{ fontSize: '13px', color: '#9E9E9E' }}>{d}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Dates + Request Change button */}
                        <div className="service-footer" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                          <div style={{ display: 'flex', gap: '32px', flexWrap: 'wrap' }}>
                            <div>
                              <p style={{ fontSize: '11px', color: '#444', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>Start Date</p>
                              <p style={{ fontSize: '13px', color: '#fff', fontWeight: 500 }}>{formatDate(service.startDate)}</p>
                            </div>
                            <div>
                              <p style={{ fontSize: '11px', color: '#444', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>Next Billing</p>
                              <p style={{ fontSize: '13px', color: '#F9A619', fontWeight: 500 }}>{formatDate(service.nextBillingDate)}</p>
                            </div>
                          </div>

                          {/* Request Plan Change button */}
                          {service.status === 'active' && (
                            <button
                              className="change-plan-btn"
                              onClick={(e) => handleOpenChangeModal(service, e)}
                              style={{
                                padding: '8px 16px', borderRadius: '10px', fontSize: '12px', fontWeight: 600,
                                border: '1px solid rgba(249,166,25,0.3)', backgroundColor: 'rgba(249,166,25,0.08)',
                                color: '#F9A619', cursor: 'pointer', transition: 'all 0.15s',
                                display: 'flex', alignItems: 'center', gap: '6px',
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(249,166,25,0.15)'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'rgba(249,166,25,0.08)'; }}
                            >
                              <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                              Request Plan Change
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Plan Change Request Modal */}
      {showChangeModal && selectedService && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: '20px',
        }}>
          <div className="modal-card" style={{
            backgroundColor: '#1A1A1A', border: '1px solid #272727',
            borderRadius: '20px', padding: '32px', width: '100%', maxWidth: '480px',
            maxHeight: '90vh', overflowY: 'auto',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 900, color: '#fff' }}>Request Plan Change</h2>
              <button
                onClick={() => setShowChangeModal(false)}
                style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer' }}
              >
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            {/* Service info */}
            <div style={{
              backgroundColor: '#212121', border: '1px solid #272727',
              borderRadius: '12px', padding: '14px 16px', marginBottom: '20px',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <p style={{ fontSize: '13px', fontWeight: 600, color: '#fff' }}>{selectedService.name}</p>
              <p style={{ fontSize: '13px', color: '#F9A619', fontWeight: 700 }}>{formatCurrency(selectedService.monthlyCost)}/mo</p>
            </div>

            {/* Change type */}
            <div style={{ marginBottom: '20px' }}>
              <p style={{ fontSize: '11px', fontWeight: 700, color: '#616161', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '10px' }}>
                Request Type
              </p>
              <div className="change-type-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {[
                  { value: 'upgrade', label: '⬆️ Upgrade', desc: 'Add more features or scale up' },
                  { value: 'downgrade', label: '⬇️ Downgrade', desc: 'Reduce scope or scale down' },
                  { value: 'cancel', label: '❌ Cancel', desc: 'Cancel this service' },
                  { value: 'other', label: '💬 Other', desc: 'Something else' },
                ].map((option) => (
                  <div
                    key={option.value}
                    onClick={() => setChangeType(option.value as typeof changeType)}
                    style={{
                      padding: '12px', borderRadius: '10px', cursor: 'pointer',
                      border: changeType === option.value ? '1px solid rgba(249,166,25,0.4)' : '1px solid #272727',
                      backgroundColor: changeType === option.value ? 'rgba(249,166,25,0.08)' : 'transparent',
                      transition: 'all 0.15s',
                    }}
                  >
                    <p style={{ fontSize: '13px', fontWeight: 600, color: changeType === option.value ? '#F9A619' : '#fff', marginBottom: '3px' }}>
                      {option.label}
                    </p>
                    <p className="change-type-desc" style={{ fontSize: '11px', color: '#555' }}>{option.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Description */}
            <div style={{ marginBottom: '20px' }}>
              <p style={{ fontSize: '11px', fontWeight: 700, color: '#616161', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '8px' }}>
                Details
              </p>
              <textarea
                placeholder="Describe what you need changed and why..."
                value={changeDescription}
                onChange={(e) => setChangeDescription(e.target.value)}
                rows={4}
                style={{
                  width: '100%', padding: '12px 14px', borderRadius: '12px',
                  fontSize: '13px', color: '#fff', backgroundColor: '#212121',
                  border: '1px solid #2A2A2A', outline: 'none', resize: 'vertical',
                  lineHeight: 1.6, fontFamily: 'inherit', boxSizing: 'border-box',
                  transition: 'border-color 0.15s',
                }}
                onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
              />
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setShowChangeModal(false)}
                disabled={submitting}
                style={{
                  flex: 1, padding: '11px', borderRadius: '12px', fontSize: '13px', fontWeight: 600,
                  border: '1px solid #272727', backgroundColor: 'transparent', color: '#757575',
                  cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.5 : 1,
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitChange}
                disabled={submitting || !changeDescription.trim()}
                style={{
                  flex: 2, padding: '11px', borderRadius: '12px', fontSize: '13px', fontWeight: 700,
                  border: 'none',
                  backgroundColor: !changeDescription.trim() ? '#333' : submitting ? '#c47d0e' : '#F9A619',
                  color: !changeDescription.trim() ? '#555' : '#212121',
                  cursor: submitting || !changeDescription.trim() ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                }}
              >
                {submitting ? (
                  <>
                    <svg style={{ animation: 'spin 1s linear infinite' }} width="14" height="14" fill="none" viewBox="0 0 24 24">
                      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                      <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Submitting...
                  </>
                ) : 'Submit Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        /* ── Tablet (≤768px) ── */
        @media (max-width: 768px) {
          .page-header      { margin-bottom: 20px !important; }
          .summary-grid     { grid-template-columns: repeat(3, 1fr) !important; gap: 10px !important; margin-bottom: 20px !important; }
          .summary-card     { padding: 16px !important; border-radius: 14px !important; }
          .summary-value    { font-size: 18px !important; }
          .service-header-row { padding: 16px 18px !important; }
          .service-expanded   { padding: 0 18px 18px !important; }
          .modal-card         { padding: 24px 20px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          /* Header */
          .page-header   { margin-bottom: 16px !important; }
          .page-title    { font-size: 22px !important; }
          .page-subtitle { font-size: 13px !important; }

          /* Summary cards — stay 3-col but very compact */
          .summary-grid  { grid-template-columns: repeat(3, 1fr) !important; gap: 8px !important; margin-bottom: 16px !important; }
          .summary-card  { padding: 12px 8px !important; border-radius: 12px !important; }
          .summary-icon  { font-size: 16px !important; margin-bottom: 6px !important; }
          .summary-value { font-size: 14px !important; margin-bottom: 2px !important; }
          .summary-label { font-size: 10px !important; }

          /* Service header row — tighter, name gets more room */
          .service-header-row { padding: 14px 14px !important; gap: 10px !important; }
          .service-icon       { width: 36px !important; height: 36px !important; font-size: 16px !important; border-radius: 10px !important; }
          .service-name       { font-size: 14px !important; }

          /* Price + status — hide price text on very small to avoid crunch,
             keep status badge and chevron always visible */
          .service-header-right { gap: 10px !important; }
          .service-price        { font-size: 14px !important; }
          .service-per-month    { display: none !important; }

          /* Expanded section */
          .service-expanded { padding: 0 14px 16px !important; }

          /* Request Plan Change button — full width on phone */
          .service-footer   { flex-direction: column !important; align-items: stretch !important; gap: 14px !important; }
          .change-plan-btn  { width: 100% !important; justify-content: center !important; padding: 10px 16px !important; }

          /* Modal */
          .modal-card        { letter-spacing: 0.10px !important; padding: 20px 16px !important; border-radius: 16px !important; }
          .change-type-desc  { display: none !important; }
        }
      `}</style>
    </Layout>
  );
}