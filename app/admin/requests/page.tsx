'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Request {
  id: string;
  title: string;
  description: string;
  status: 'submitted' | 'in-review' | 'in-progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high';
  serviceName?: string;
  clientName: string;
  clientId: string;
  createdAt: string;
  updatedAt: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  submitted: { label: 'Submitted', color: '#3B82F6', bg: 'rgba(59,130,246,0.1)', border: 'rgba(59,130,246,0.2)' },
  'in-review': { label: 'In Review', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)' },
  'in-progress': { label: 'In Progress', color: '#F9A619', bg: 'rgba(249,166,25,0.1)', border: 'rgba(249,166,25,0.2)' },
  completed: { label: 'Completed', color: '#22C55E', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.2)' },
  cancelled: { label: 'Cancelled', color: '#EF4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)' },
};

const PRIORITY_CONFIG: Record<string, { color: string; label: string }> = {
  low: { color: '#555', label: 'Low' },
  medium: { color: '#F59E0B', label: 'Medium' },
  high: { color: '#EF4444', label: 'High' },
};

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'in-review', label: 'In Review' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
];

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function AdminRequestsPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const res = await fetch('/api/admin/requests');
        if (res.ok) {
          const data = await res.json();
          setRequests(data.requests || []);
        }
      } catch {
        console.error('Failed to fetch requests');
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  const handleStatusChange = async (requestId: string, newStatus: string) => {
    setUpdatingId(requestId);
    try {
      const res = await fetch(`/api/requests/${requestId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setRequests((prev) =>
          prev.map((r) => r.id === requestId ? { ...r, status: newStatus as Request['status'] } : r)
        );
      }
    } catch {
      console.error('Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = requests
    .filter((r) => activeTab === 'all' || r.status === activeTab)
    .filter((r) =>
      search === '' ||
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.clientName.toLowerCase().includes(search.toLowerCase())
    );

  const counts = {
    all: requests.length,
    submitted: requests.filter((r) => r.status === 'submitted').length,
    'in-review': requests.filter((r) => r.status === 'in-review').length,
    'in-progress': requests.filter((r) => r.status === 'in-progress').length,
    completed: requests.filter((r) => r.status === 'completed').length,
  };

  return (
    <Layout>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>

        {/* Header */}
        <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 className="page-title" style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '4px' }}>
              Request Queue
            </h1>
            <p className="page-subtitle" style={{ fontSize: '14px', color: '#555' }}>
              Manage and respond to all client requests.
            </p>
          </div>
          {/* Stats row */}
          <div className="stats-row" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {[
              { label: 'Total', value: counts.all, color: '#fff' },
              { label: 'Submitted', value: counts.submitted, color: '#3B82F6' },
              { label: 'In Progress', value: counts['in-progress'], color: '#F9A619' },
            ].map((stat) => (
              <div key={stat.label} className="stat-pill" style={{
                backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
                borderRadius: '12px', padding: '10px 16px', textAlign: 'center',
              }}>
                <p style={{ fontSize: '20px', fontWeight: 900, color: stat.color }}>{stat.value}</p>
                <p style={{ fontSize: '11px', color: '#555' }}>{stat.label}</p>
              </div>
            ))}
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
            placeholder="Search by title or client name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%', padding: '10px 14px 10px 38px',
              borderRadius: '12px', fontSize: '13px', color: '#fff',
              backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
              outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
              transition: 'border-color 0.15s',
            }}
            onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
            onBlur={(e) => { e.target.style.borderColor = '#1E1E1E'; }}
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
                color: activeTab === tab.key ? '#F9A619' : '#555',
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
            <p style={{ fontSize: '15px', fontWeight: 700, color: '#fff', marginBottom: '6px' }}>
              {search ? 'No matching requests' : 'No requests yet'}
            </p>
            <p style={{ fontSize: '13px', color: '#555' }}>
              {search ? 'Try a different search term.' : 'Client requests will appear here.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filtered.map((request) => {
              const statusCfg = STATUS_CONFIG[request.status];
              const priorityCfg = PRIORITY_CONFIG[request.priority];
              return (
                <div
                  key={request.id}
                  className="request-card"
                  style={{
                    backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
                    borderRadius: '16px', padding: '18px 20px',
                    transition: 'border-color 0.15s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#2A2A2A'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#1E1E1E'; }}
                >
                  <div className="card-inner" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>

                    {/* Left: info */}
                    <div style={{ display: 'flex', gap: '12px', flex: 1, minWidth: 0 }}>
                      {/* Priority dot */}
                      <div style={{ paddingTop: '4px' }}>
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: priorityCfg.color }} />
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        {/* Title */}
                        <p
                          onClick={() => router.push(`/requests/${request.id}`)}
                          style={{ fontSize: '14px', fontWeight: 600, color: '#fff', marginBottom: '6px', cursor: 'pointer' }}
                          onMouseEnter={(e) => { e.currentTarget.style.color = '#F9A619'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.color = '#fff'; }}
                        >
                          {request.title}
                        </p>
                        {/* Meta */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          {/* Client avatar + name */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <div style={{
                              width: '20px', height: '20px', borderRadius: '6px',
                              backgroundColor: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: '9px', fontWeight: 700, color: '#3B82F6',
                            }}>
                              {getInitials(request.clientName)}
                            </div>
                            <span style={{ fontSize: '12px', color: '#757575' }}>{request.clientName}</span>
                          </div>
                          {request.serviceName && (
                            <span style={{ fontSize: '11px', color: '#444', backgroundColor: '#212121', border: '1px solid #2A2A2A', padding: '1px 7px', borderRadius: '5px' }}>
                              {request.serviceName}
                            </span>
                          )}
                          <span className="req-date" style={{ fontSize: '11px', color: '#444' }}>{formatDate(request.createdAt)}</span>
                          <span style={{ fontSize: '11px', color: priorityCfg.color, fontWeight: 500 }}>
                            {priorityCfg.label} Priority
                          </span>
                        </div>
                        {/* Description preview */}
                        {request.description && (
                          <p style={{
                            fontSize: '12px', color: '#555', marginTop: '8px',
                            lineHeight: 1.5, overflow: 'hidden',
                            display: '-webkit-box', WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical' as const,
                          }}>
                            {request.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right: status selector + view button */}
                    <div className="card-actions" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px', flexShrink: 0 }}>
                      {/* Status selector */}
                      <div style={{ position: 'relative' }}>
                        <select
                          value={request.status}
                          onChange={(e) => handleStatusChange(request.id, e.target.value)}
                          disabled={updatingId === request.id}
                          style={{
                            padding: '5px 10px', borderRadius: '20px',
                            fontSize: '11px', fontWeight: 600,
                            backgroundColor: statusCfg.bg, color: statusCfg.color,
                            border: `1px solid ${statusCfg.border}`,
                            cursor: 'pointer', outline: 'none',
                            appearance: 'none', paddingRight: '24px',
                            opacity: updatingId === request.id ? 0.5 : 1,
                          }}
                        >
                          <option value="submitted">Submitted</option>
                          <option value="in-review">In Review</option>
                          <option value="in-progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        <svg style={{ position: 'absolute', right: '7px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                          width="10" height="10" fill="none" stroke={statusCfg.color} strokeWidth="2" viewBox="0 0 24 24">
                          <path d="M19.5 8.25l-7.5 7.5-7.5-7.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      {/* View button */}
                      <button
                        onClick={() => router.push(`/requests/${request.id}`)}
                        style={{
                          padding: '6px 12px', borderRadius: '8px',
                          fontSize: '11px', fontWeight: 600,
                          border: '1px solid #272727', backgroundColor: 'transparent',
                          color: '#757575', cursor: 'pointer', transition: 'all 0.15s',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#222';
                          e.currentTarget.style.color = '#fff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = '#757575';
                        }}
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

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        select option { background-color: #1A1A1A; color: #fff; }

        /* ── Tablet (≤768px) ── */
        @media (max-width: 768px) {
          .page-header { margin-bottom: 20px !important; }
          .request-card { padding: 14px 16px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          /* Header */
          .page-header { flex-direction: column !important; gap: 14px !important; margin-bottom: 16px !important; }
          .page-title { font-size: 20px !important; }
          .page-subtitle { font-size: 13px !important; }

          /* Stats — 3-col grid (exactly 3 pills) */
          .stats-row { width: 100% !important; display: grid !important; grid-template-columns: repeat(3, 1fr) !important; gap: 8px !important; flex-wrap: unset !important; }
          .stat-pill { padding: 10px 8px !important; border-radius: 10px !important; text-align: center !important; }
          .stat-pill p:first-child { font-size: 18px !important; margin-bottom: 2px !important; }
          .stat-pill p:last-child { font-size: 10px !important; }

          /* Tabs — scrollable */
          .tabs-bar { overflow-x: auto !important; overflow-y: visible !important; -webkit-overflow-scrolling: touch !important; scrollbar-width: none !important; gap: 0 !important; }
          .tabs-bar::-webkit-scrollbar { display: none !important; }
          .tab-btn { padding: 7px 10px !important; font-size: 12px !important; }

          /* Request cards */
          .request-card { padding: 12px 14px !important; border-radius: 14px !important; }

          /* Card inner — stack vertically */
          .card-inner { flex-direction: column !important; gap: 10px !important; flex-wrap: nowrap !important; }

          /* Actions — move to bottom, row layout */
          .card-actions {
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            width: 100% !important;
            flex-shrink: unset !important;
            padding-top: 10px !important;
            border-top: 1px solid #222 !important;
            gap: 8px !important;
          }

          /* Hide date on phone */
          .req-date { display: none !important; }
        }
      `}</style>
    </Layout>
  );
}