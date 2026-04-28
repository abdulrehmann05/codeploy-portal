'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Request {
  id: string;
  title: string;
  status: 'submitted' | 'in-review' | 'in-progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high';
  serviceName?: string;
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

const PRIORITY_CONFIG: Record<string, { color: string }> = {
  low: { color: '#555' },
  medium: { color: '#F59E0B' },
  high: { color: '#EF4444' },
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

export default function RequestsPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const res = await fetch('/api/requests');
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

  const filtered = activeTab === 'all'
    ? requests
    : requests.filter((r) => r.status === activeTab);

  return (
    <Layout>
      <div style={{ maxWidth: '860px', margin: '0 auto' }}>

        {/* Header */}
        <div
          className="requests-header"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}
        >
          <div>
            <h1 className="requests-title" style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '4px' }}>
              Requests
            </h1>
            <p className="requests-subtitle" style={{ fontSize: '14px', color: '#555' }}>
              Track and manage your edit & change requests.
            </p>
          </div>
          <button
            onClick={() => router.push('/requests/new')}
            className="new-request-btn"
            style={{
              padding: '10px 20px', borderRadius: '12px',
              fontSize: '13px', fontWeight: 700,
              border: 'none', backgroundColor: '#F9A619',
              color: '#212121', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '8px',
              transition: 'opacity 0.15s', flexShrink: 0,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.85'; }}
            onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
          >
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path d="M12 4.5v15m7.5-7.5h-15" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            New Request
          </button>
        </div>

        {/* Tabs */}
        <div
          className="tabs-row"
          style={{ display: 'flex', gap: '4px', marginBottom: '20px', borderBottom: '1px solid #1E1E1E', paddingBottom: '0' }}
        >
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className="tab-btn"
              style={{
                padding: '8px 16px',
                fontSize: '13px', fontWeight: activeTab === tab.key ? 700 : 400,
                color: activeTab === tab.key ? '#F9A619' : '#555',
                background: 'none', border: 'none', cursor: 'pointer',
                borderBottom: activeTab === tab.key ? '2px solid #F9A619' : '2px solid transparent',
                marginBottom: '-1px',
                transition: 'all 0.15s',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.label}
              {tab.key === 'all' && requests.length > 0 && (
                <span style={{
                  marginLeft: '6px', fontSize: '10px', fontWeight: 700,
                  backgroundColor: 'rgba(249,166,25,0.1)', color: '#F9A619',
                  padding: '1px 6px', borderRadius: '10px',
                }}>
                  {requests.length}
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
              margin: '0 auto 16px',
            }}>
              <svg width="20" height="20" fill="none" stroke="#F9A619" strokeWidth="1.5" viewBox="0 0 24 24">
                <path d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#fff', marginBottom: '6px' }}>
              {activeTab === 'all' ? 'No requests yet' : `No ${activeTab.replace('-', ' ')} requests`}
            </h3>
            <p style={{ fontSize: '13px', color: '#555', marginBottom: '20px' }}>
              {activeTab === 'all' ? "Submit your first request and we'll get right on it." : 'No requests with this status.'}
            </p>
            {activeTab === 'all' && (
              <button
                onClick={() => router.push('/requests/new')}
                style={{
                  padding: '10px 20px', borderRadius: '12px',
                  fontSize: '13px', fontWeight: 700,
                  border: 'none', backgroundColor: '#F9A619',
                  color: '#212121', cursor: 'pointer',
                }}
              >
                Submit a Request
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filtered.map((request) => {
              const statusCfg = STATUS_CONFIG[request.status];
              const priorityCfg = PRIORITY_CONFIG[request.priority];
              return (
                <div
                  key={request.id}
                  onClick={() => router.push(`/requests/${request.id}`)}
                  className="request-row"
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: 0 }}>
                    <div style={{
                      width: '8px', height: '8px', borderRadius: '50%',
                      backgroundColor: priorityCfg.color, flexShrink: 0,
                    }} />
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: '14px', fontWeight: 600, color: '#fff', marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {request.title}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        {request.serviceName && (
                          <span style={{ fontSize: '11px', color: '#555' }}>{request.serviceName}</span>
                        )}
                        <span className="request-date" style={{ fontSize: '11px', color: '#444' }}>{formatDate(request.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="request-right" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                    <span style={{
                      fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px',
                      backgroundColor: statusCfg.bg, color: statusCfg.color, border: `1px solid ${statusCfg.border}`,
                      whiteSpace: 'nowrap',
                    }}>
                      {statusCfg.label}
                    </span>
                    <svg className="request-arrow" width="14" height="14" fill="none" stroke="#333" strokeWidth="2" viewBox="0 0 24 24">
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
          .requests-header { margin-bottom: 20px !important; }
          .requests-title { font-size: 22px !important; }
          .request-row { padding: 14px 16px !important; gap: 12px !important; }
          .tab-btn { padding: 8px 12px !important; font-size: 12px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          /* Header */
          .requests-header {
          margin-bottom: 16px !important;
          flex-direction: row !important;
          align-items: center !important;
          justify-content: space-between !important;
          flex-wrap: nowrap !important; }
          .requests-title { font-size: 22px !important; margin-bottom: 4px !important; margin-top: 7px !important; }
          .requests-subtitle { font-size: 13px !important; letter-spacing: 0.15px !important; }
          .new-request-btn {
            padding: 10px 10px 9px 5px !important;
          margin-top: -10px !important;
          font-size: 13px !important;
          border-radius: 10px !important;
          white-space: nowrap !important;;
          }

          /* Tabs — scrollable row, no wrapping */
          .tabs-row {
            overflow-x: auto !important;
            overflow-y: visible !important;
            -webkit-overflow-scrolling: touch !important;
            scrollbar-width: none !important;
            gap: 0 !important;
            margin-bottom: 16px !important;
          }
          .tabs-row::-webkit-scrollbar { display: none !important; }
          .tab-btn {
            padding: 7px 12px !important;
            font-size: 12px !important;
            flex-shrink: 0 !important;
          }

          /* Request rows */
          .request-row {
            padding: 12px 14px !important;
            gap: 10px !important;
            border-radius: 14px !important;
          }
          .request-date { display: none !important; }
          .request-arrow { display: none !important; }
          .request-right { gap: 6px !important; }
        }
      `}</style>
    </Layout>
  );
}