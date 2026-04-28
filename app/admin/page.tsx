'use client';

import Layout from '@/components/shared/Layout';
import Link from 'next/link';
import { useEffect, useState } from 'react';

interface Stats {
  totalClients: number;
  activeClients: number;
  openRequests: number;
  unpaidInvoices: number;
  mrr: number;
}

interface AuditLog {
  id: string;
  action: string;
  adminName: string;
  targetName: string | null;
  details: string;
  link: string | null;
  createdAt: string;
}

const ACTION_CONFIG: Record<string, { label: string; icon: string; color: string; bg: string }> = {
  invoice_created:        { label: 'Invoice Created',        icon: '🧾', color: '#F9A619', bg: 'rgba(249,166,25,0.1)' },
  invoice_status_changed: { label: 'Invoice Updated',        icon: '💳', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
  request_status_changed: { label: 'Request Updated',        icon: '📋', color: '#3B82F6', bg: 'rgba(59,130,246,0.1)' },
  client_invited:         { label: 'Client Invited',         icon: '✉️', color: '#22C55E', bg: 'rgba(34,197,94,0.1)'  },
  client_status_changed:  { label: 'Client Updated',         icon: '👤', color: '#8B5CF6', bg: 'rgba(139,92,246,0.1)' },
  service_created:        { label: 'Service Created',        icon: '⚡', color: '#F9A619', bg: 'rgba(249,166,25,0.1)' },
  service_status_changed: { label: 'Service Updated',        icon: '🔧', color: '#555',    bg: 'rgba(255,255,255,0.05)' },
  payment_reviewed:       { label: 'Payment Reviewed',       icon: '✅', color: '#22C55E', bg: 'rgba(34,197,94,0.1)'  },
};

function formatTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const quickActions = [
  {
    label: 'Manage Clients',
    description: 'View, add and manage all client accounts.',
    href: '/admin/clients',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
        <path d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    color: '#F9A619', bg: 'rgba(249,166,25,0.08)', border: 'rgba(249,166,25,0.15)',
  },
  {
    label: 'Request Queue',
    description: 'Review and manage all open client requests.',
    href: '/admin/requests',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
        <path d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    color: '#22C55E', bg: 'rgba(34,197,94,0.08)', border: 'rgba(34,197,94,0.15)',
  },
  {
    label: 'Invoices',
    description: 'Create and manage client invoices.',
    href: '/admin/invoices',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
        <path d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    color: '#F59E0B', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.15)',
  },
  {
    label: 'Messages',
    description: 'View and respond to all client messages.',
    href: '/admin/messages',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
        <path d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    color: '#3B82F6', bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.15)',
  },
];

export default function AdminPage() {
  const [stats, setStats] = useState<Stats>({
    totalClients: 0, activeClients: 0,
    openRequests: 0, unpaidInvoices: 0, mrr: 0,
  });
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/admin/stats');
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch { /* stats remain at 0 */ }
    };

    const fetchLogs = async () => {
      try {
        const res = await fetch('/api/admin/audit-logs');
        if (res.ok) {
          const data = await res.json();
          setAuditLogs(data.logs || []);
        }
      } catch { /* logs remain empty */ }
      finally { setLogsLoading(false); }
    };

    fetchStats();
    fetchLogs();
  }, []);

  const statCards = [
    {
      label: 'Total Clients', value: stats.totalClients,
      color: '#F9A619', bg: 'rgba(249,166,25,0.08)', border: 'rgba(249,166,25,0.15)',
      icon: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" strokeLinecap="round" strokeLinejoin="round" /></svg>,
    },
    {
      label: 'Active Clients', value: stats.activeClients,
      color: '#22C55E', bg: 'rgba(34,197,94,0.08)', border: 'rgba(34,197,94,0.15)',
      icon: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" /></svg>,
    },
    {
      label: 'Open Requests', value: stats.openRequests,
      color: '#3B82F6', bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.15)',
      icon: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" strokeLinecap="round" strokeLinejoin="round" /></svg>,
    },
    {
      label: 'Monthly Revenue', value: `$${stats.mrr.toLocaleString()}`,
      color: '#A78BFA', bg: 'rgba(167,139,250,0.08)', border: 'rgba(167,139,250,0.15)',
      icon: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" /></svg>,
    },
  ];

  return (
    <Layout>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

        {/* Header */}
        <div
          className="admin-header"
          style={{ marginBottom: '32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <div>
            <h1 className="admin-title" style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '6px' }}>
              Admin Overview
            </h1>
            <p className="admin-subtitle" style={{ fontSize: '14px', color: '#555' }}>Manage clients, requests, invoices and messages.</p>
          </div>
          <Link
            href="/admin/clients/invite"
            className="invite-btn"
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '10px 18px', borderRadius: '12px',
              backgroundColor: '#F9A619', color: '#212121',
              fontSize: '13px', fontWeight: 700, textDecoration: 'none',
              transition: 'opacity 0.15s', flexShrink: 0,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.85'; }}
            onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
          >
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M12 4.5v15m7.5-7.5h-15" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Invite Client
          </Link>
        </div>

        {/* Stats */}
        <div
          className="stats-grid"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '32px' }}
        >
          {statCards.map((stat) => (
            <div
              key={stat.label}
              className="stat-card"
              style={{
                backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
                borderRadius: '16px', padding: '20px',
              }}
            >
              <div
                className="stat-icon"
                style={{
                  width: '36px', height: '36px', borderRadius: '10px',
                  backgroundColor: stat.bg, border: `1px solid ${stat.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: stat.color, marginBottom: '14px',
                }}
              >
                {stat.icon}
              </div>
              <p className="stat-value" style={{ fontSize: '28px', fontWeight: 900, color: '#fff', lineHeight: 1, marginBottom: '6px' }}>
                {stat.value}
              </p>
              <p className="stat-label" style={{ fontSize: '12px', color: '#555', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div
          className="card-padded"
          style={{
            backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
            borderRadius: '16px', padding: '24px', marginBottom: '16px',
          }}
        >
          <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '16px' }}>
            Quick Actions
          </h2>
          <div
            className="actions-grid"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}
          >
            {quickActions.map((action) => (
              <Link key={action.label} href={action.href} style={{ textDecoration: 'none' }}>
                <div
                  className="action-item"
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '14px 16px', borderRadius: '12px',
                    border: '1px solid #1E1E1E', backgroundColor: 'transparent',
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget as HTMLDivElement;
                    el.style.backgroundColor = action.bg;
                    el.style.borderColor = action.border;
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget as HTMLDivElement;
                    el.style.backgroundColor = 'transparent';
                    el.style.borderColor = '#1E1E1E';
                  }}
                >
                  <div style={{
                    width: '38px', height: '38px', borderRadius: '10px',
                    backgroundColor: action.bg, border: `1px solid ${action.border}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: action.color, flexShrink: 0,
                  }}>
                    {action.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: '13px', fontWeight: 600, color: '#fff' }}>{action.label}</p>
                    <p className="action-description" style={{ fontSize: '12px', color: '#555', marginTop: '2px' }}>{action.description}</p>
                  </div>
                  <svg style={{ marginLeft: 'auto', flexShrink: 0 }} width="14" height="14" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24">
                    <path d="M8.25 4.5l7.5 7.5-7.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div style={{
          backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
          borderRadius: '16px', overflow: 'hidden',
        }}>
          <div className="activity-header" style={{ padding: '20px 24px', borderBottom: '1px solid #1E1E1E' }}>
            <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>Recent Activity</h2>
          </div>

          {logsLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}>
              <svg style={{ animation: 'spin 1s linear infinite' }} width="20" height="20" fill="none" viewBox="0 0 24 24">
                <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
                <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          ) : auditLogs.length === 0 ? (
            <div style={{
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              padding: '48px 0', gap: '10px',
            }}>
              <svg width="32" height="32" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24">
                <path d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p style={{ fontSize: '13px', color: '#555' }}>No activity yet — actions will appear here.</p>
            </div>
          ) : (
            <div>
              {auditLogs.map((log, i) => {
                const cfg = ACTION_CONFIG[log.action] || {
                  label: log.action, icon: '📝', color: '#555', bg: 'rgba(255,255,255,0.05)',
                };
                const content = (
                  <div
                    className="activity-row"
                    style={{
                      display: 'flex', alignItems: 'center', gap: '12px',
                      padding: '14px 24px',
                      borderBottom: i < auditLogs.length - 1 ? '1px solid #1E1E1E' : 'none',
                      transition: 'background-color 0.15s',
                      cursor: log.link ? 'pointer' : 'default',
                    }}
                    onMouseEnter={(e) => { if (log.link) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                  >
                    <div style={{
                      width: '34px', height: '34px', borderRadius: '9px', flexShrink: 0,
                      backgroundColor: cfg.bg,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '14px',
                    }}>
                      {cfg.icon}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: '13px', fontWeight: 600, color: '#fff', marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {log.details}
                      </p>
                      <p style={{ fontSize: '11px', color: '#555', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        by {log.adminName}
                        {log.targetName ? ` · ${log.targetName}` : ''}
                      </p>
                    </div>
                    <p className="activity-time" style={{ fontSize: '11px', color: '#444', flexShrink: 0 }}>
                      {formatTime(log.createdAt)}
                    </p>
                  </div>
                );

                return log.link ? (
                  <Link key={log.id} href={log.link} style={{ textDecoration: 'none', display: 'block' }}>
                    {content}
                  </Link>
                ) : (
                  <div key={log.id}>{content}</div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        /* ── Tablet (≤768px) ── */
        @media (max-width: 768px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 12px !important; margin-bottom: 20px !important; }
          .actions-grid { grid-template-columns: 1fr !important; }
          .admin-header { margin-bottom: 20px !important; }
          .activity-header { padding: 16px !important; }
          .activity-row { padding: 12px 16px !important; }
          .card-padded { padding: 20px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          /* Header — stack vertically */
          .admin-header {
          align-items: flex-start !important;
          margin-bottom: 16px !important;
          gap: 12px !important; }
          .admin-title { font-size: 22px !important; margin-bottom: 4px !important; margin-top: 7px !important; }
          .admin-subtitle { font-size: 13px !important; letter-spacing: 0.15px !important; }
          .invite-btn {
          padding: 10px 10px 9px 5px !important;
          margin-top: 10px !important;
          font-size: 13px !important;
          border-radius: 10px !important;
          white-space: nowrap !important; }

          /* Stats — identical to client dashboard */
          .stats-grid {
            grid-template-columns: repeat(1, 1fr) !important;
            gap: 10px !important;
            margin-bottom: 14px !important;
          }
          .stat-card { padding: 16px 16px 16px 25px !important; border-radius: 14px !important; }

          /* Icon size + alignment */
          .stat-card > div:first-child {
          width: 42px !important;
          height: 42px !important;
          border-radius: 12px !important;
          margin-bottom: 12px !important; }

          .stat-card svg {
          width: 20px !important;
          height: 20px !important; }

          .stat-value { font-size: 24px !important; margin-left: 8px !important; }
          .stat-label { font-size: 11px !important; letter-spacing: 0.75px !important; margin-left: 8px !important; }

          /* Quick Actions */
          .card-padded { padding: 14px !important; border-radius: 12px !important; }
          .action-item { padding: 10px 12px !important; gap: 10px !important; }
          .action-description { font-size: 11px !important; }

          /* Activity — identical to client dashboard */
          .activity-header { padding: 14px 12px !important; }

          .activity-row { padding: 10px 14px !important; gap: 8px !important; }
          .activity-row > div:first-child {
           width: 30px !important;
           height: 30px !important;
           font-size: 13px !important; }

           .activity-row p:first-child {
           font-size: 13px !important; 
           letter-spacing: 0.30px !important; }

          .activity-row div:nth-child(2) {
            margin-left: 2px !important; 
            letter-spacing: 0.3px !important; 
            font-weight: 500 !important; }
           
           .activity-row p:last-child {
            font-size: 10px !important; }

          .activity-time { font-size: 10px !important; color: #3A3A3A !important; }
        }
      `}</style>
    </Layout>
  );
}