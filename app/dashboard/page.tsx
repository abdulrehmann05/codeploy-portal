'use client';

import Layout from '@/components/shared/Layout';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

interface Stats {
  activeServices: number;
  openRequests: number;
  pendingInvoices: number;
  unreadMessages: number;
  nextBillingDate: string | null;
  nextBillingInvoiceId: string | null;
  totalRequests?: number;
  hasPaidInvoice?: boolean;
}

const ACTIVITY_ICONS: Record<string, { icon: string; color: string; bg: string }> = {
  new_invoice:       { icon: '🧾', color: '#F9A619', bg: 'rgba(249,166,25,0.1)' },
  request_status:    { icon: '📋', color: '#3B82F6', bg: 'rgba(59,130,246,0.1)' },
  new_message:       { icon: '💬', color: '#22C55E', bg: 'rgba(34,197,94,0.1)'  },
  new_request:       { icon: '📥', color: '#8B5CF6', bg: 'rgba(139,92,246,0.1)' },
  payment_submitted: { icon: '💳', color: '#F9A619', bg: 'rgba(249,166,25,0.1)' },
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

function formatBillingDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

const quickActions = [
  {
    label: 'Submit a Request',
    description: 'Need an edit or change? Let us know.',
    href: '/requests',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
        <path d="M12 4.5v15m7.5-7.5h-15" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    color: '#F9A619', bg: 'rgba(249,166,25,0.08)', border: 'rgba(249,166,25,0.15)',
  },
  {
    label: 'Send a Message',
    description: 'Chat directly with the Codeploy team.',
    href: '/messages',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
        <path d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    color: '#3B82F6', bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.15)',
  },
  {
    label: 'View Billing',
    description: 'Check invoices and payment history.',
    href: '/billing',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
        <path d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    color: '#22C55E', bg: 'rgba(34,197,94,0.08)', border: 'rgba(34,197,94,0.15)',
  },
];

const POLL_INTERVAL = 30000;

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({
    activeServices: 0,
    openRequests: 0,
    pendingInvoices: 0,
    unreadMessages: 0,
    nextBillingDate: null,
    nextBillingInvoiceId: null,
    totalRequests: 0,
    hasPaidInvoice: false,
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [activity, setActivity] = useState<Notification[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const statsIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const activityIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchStats = async (silent = false) => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        if (data.stats) setStats(data.stats);
      }
    } catch {
      // silently fail
    } finally {
      if (!silent) setStatsLoading(false);
    }
  };

  const fetchActivity = async (silent = false) => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setActivity(data.notifications || []);
      }
    } catch {
      // silently fail
    } finally {
      if (!silent) setActivityLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchActivity();
  }, []);

  useEffect(() => {
    statsIntervalRef.current = setInterval(() => fetchStats(true), POLL_INTERVAL);
    activityIntervalRef.current = setInterval(() => fetchActivity(true), POLL_INTERVAL);
    return () => {
      if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
      if (activityIntervalRef.current) clearInterval(activityIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchStats(true);
        fetchActivity(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Dynamic Getting Started steps derived from real stats
  const gettingStartedSteps = [
    { label: 'Account created & verified', done: true },
    { label: 'First login to the portal', done: true },
    { label: 'Active service assigned by Codeploy', done: !statsLoading && stats.activeServices > 0 },
    { label: 'Submit your first change request', done: !statsLoading && (stats.totalRequests ?? stats.openRequests) > 0 },
    { label: 'Review and pay your first invoice', done: !statsLoading && stats.hasPaidInvoice === true },
  ];

  const doneCount = gettingStartedSteps.filter((s) => s.done).length;
  const progressPct = Math.round((doneCount / gettingStartedSteps.length) * 100);
  const allDone = doneCount === gettingStartedSteps.length;

  const statCards = [
    {
      label: 'Active Services',
      value: statsLoading ? '—' : String(stats.activeServices),
      icon: (
        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
          <path d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28z" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      color: '#F9A619', bg: 'rgba(249,166,25,0.08)', border: 'rgba(249,166,25,0.15)',
      href: '/services',
    },
    {
      label: 'Open Requests',
      value: statsLoading ? '—' : String(stats.openRequests),
      icon: (
        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
          <path d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      color: '#22C55E', bg: 'rgba(34,197,94,0.08)', border: 'rgba(34,197,94,0.15)',
      href: '/requests',
    },
    {
      label: 'Pending Invoices',
      value: statsLoading ? '—' : String(stats.pendingInvoices),
      icon: (
        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
          <path d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      color: '#F59E0B', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.15)',
      href: '/billing',
    },
    {
      label: 'Unread Messages',
      value: statsLoading ? '—' : String(stats.unreadMessages),
      icon: (
        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
          <path d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      color: '#3B82F6', bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.15)',
      href: '/messages',
    },
  ];

  return (
    <Layout>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '32px' }} className="dashboard-header">
          <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '6px' }}>
            Dashboard
          </h1>
          <p style={{ fontSize: '14px', color: '#555' }}>Welcome to your Codeploy client portal.</p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '16px' }} className="stats-grid">
          {statCards.map((stat) => (
            <Link key={stat.label} href={stat.href} style={{ textDecoration: 'none' }}>
              <div
                className="stat-card"
                style={{
                  backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
                  borderRadius: '16px', padding: '20px', cursor: 'pointer', transition: 'border-color 0.15s',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = stat.border; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = '#1E1E1E'; }}
              >
                <div style={{
                  width: '36px', height: '36px', borderRadius: '10px',
                  backgroundColor: stat.bg, border: `1px solid ${stat.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: stat.color, marginBottom: '14px',
                }}>
                  {stat.icon}
                </div>
                <p className="stat-value" style={{ fontSize: '28px', fontWeight: 900, color: statsLoading ? '#333' : '#fff', lineHeight: 1, marginBottom: '6px' }}>
                  {stat.value}
                </p>
                <p className="stat-label" style={{ fontSize: '12px', color: '#555', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                  {stat.label}
                </p>
              </div>
            </Link>
          ))}
        </div>

        {/* Next Billing Date banner */}
        {!statsLoading && stats.nextBillingDate && (
          <Link
            href={stats.nextBillingInvoiceId ? `/billing/${stats.nextBillingInvoiceId}` : '/billing'}
            style={{ textDecoration: 'none', display: 'block', marginBottom: '16px' }}
          >
            <div
              className="billing-banner"
              style={{
                backgroundColor: '#1A1A1A',
                border: '1px solid #1E1E1E',
                borderRadius: '14px', padding: '14px 20px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                gap: '12px', transition: 'border-color 0.15s', cursor: 'pointer',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#2A2A2A'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#1E1E1E'; }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0,
                  backgroundColor: 'rgba(249,166,25,0.1)', border: '1px solid rgba(249,166,25,0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <svg width="15" height="15" fill="none" stroke="#F9A619" strokeWidth="1.5" viewBox="0 0 24 24">
                    <path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div>
                  <p style={{ fontSize: '12px', color: '#555', marginBottom: '2px' }}>Next Payment Due</p>
                  <p style={{ fontSize: '14px', fontWeight: 700, color: '#F9A619' }}>
                    {formatBillingDate(stats.nextBillingDate)}
                  </p>
                </div>
              </div>
              <div className="billing-banner-cta" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <span style={{ fontSize: '12px', color: '#555' }}>View invoice</span>
                <svg width="14" height="14" fill="none" stroke="#555" strokeWidth="1.5" viewBox="0 0 24 24">
                  <path d="M8.25 4.5l7.5 7.5-7.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          </Link>
        )}

        {/* Bottom two columns */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }} className="bottom-grid">

          {/* Quick Actions */}
          <div style={{ backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px', padding: '24px' }} className="card-padded">
            <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '16px' }}>Quick Actions</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {quickActions.map((action) => (
                <Link key={action.label} href={action.href} style={{ textDecoration: 'none' }}>
                  <div
                    className="action-item"
                    style={{
                      display: 'flex', alignItems: 'center', gap: '12px',
                      padding: '12px 14px', borderRadius: '12px',
                      border: '1px solid #1E1E1E', backgroundColor: 'transparent',
                      cursor: 'pointer', transition: 'all 0.15s',
                    }}
                    onMouseEnter={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.backgroundColor = action.bg; el.style.borderColor = action.border; }}
                    onMouseLeave={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.backgroundColor = 'transparent'; el.style.borderColor = '#1E1E1E'; }}
                  >
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '10px',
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

          {/* Getting Started */}
          <div style={{ backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px', padding: '24px' }} className="card-padded">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>Getting Started</h2>
              <span style={{
                fontSize: '11px', fontWeight: 600,
                color: allDone ? '#22C55E' : '#F9A619',
                backgroundColor: allDone ? 'rgba(34,197,94,0.08)' : 'rgba(249,166,25,0.08)',
                border: allDone ? '1px solid rgba(34,197,94,0.15)' : '1px solid rgba(249,166,25,0.15)',
                padding: '3px 8px', borderRadius: '20px', whiteSpace: 'nowrap',
              }}>
                {statsLoading ? '...' : `${doneCount} / ${gettingStartedSteps.length} done`}
              </span>
            </div>

            {/* Progress bar */}
            <div style={{ height: '3px', backgroundColor: '#272727', borderRadius: '99px', marginBottom: '20px', overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: statsLoading ? '40%' : `${progressPct}%`,
                backgroundColor: allDone ? '#22C55E' : '#F9A619',
                borderRadius: '99px',
                transition: 'width 0.5s ease',
              }} />
            </div>

            {/* Steps */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {gettingStartedSteps.map((step) => (
                <div key={step.label} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '20px', height: '20px', borderRadius: '50%', flexShrink: 0,
                    backgroundColor: step.done ? 'rgba(34,197,94,0.1)' : '#1E1E1E',
                    border: step.done ? '1px solid rgba(34,197,94,0.25)' : '1px solid #2A2A2A',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.2s',
                  }}>
                    {step.done ? (
                      <svg width="10" height="10" fill="none" stroke="#22C55E" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path d="M4.5 12.75l6 6 9-13.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <div style={{ width: '5px', height: '5px', borderRadius: '50%', backgroundColor: '#333' }} />
                    )}
                  </div>
                  <p style={{
                    fontSize: '13px',
                    color: step.done ? '#444' : '#9E9E9E',
                    fontWeight: step.done ? 400 : 500,
                    transition: 'color 0.2s',
                  }}>
                    {step.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div style={{ backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px', overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #1E1E1E' }} className="activity-header">
            <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>Recent Activity</h2>
          </div>

          {activityLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}>
              <svg style={{ animation: 'spin 1s linear infinite' }} width="20" height="20" fill="none" viewBox="0 0 24 24">
                <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
                <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          ) : activity.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 0', gap: '10px' }}>
              <svg width="32" height="32" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24">
                <path d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p style={{ fontSize: '13px', color: '#555' }}>No activity yet — actions will appear here.</p>
            </div>
          ) : (
            <div>
              {activity.slice(0, 10).map((item, i) => {
                const cfg = ACTIVITY_ICONS[item.type] || ACTIVITY_ICONS.new_message;
                const content = (
                  <div
                    className="activity-row"
                    style={{
                      display: 'flex', alignItems: 'center', gap: '12px',
                      padding: '14px 24px',
                      borderBottom: i < Math.min(activity.length, 10) - 1 ? '1px solid #1E1E1E' : 'none',
                      cursor: item.link ? 'pointer' : 'default',
                      transition: 'background-color 0.15s',
                    }}
                    onMouseEnter={(e) => { if (item.link) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                  >
                    <div style={{
                      width: '34px', height: '34px', borderRadius: '9px', flexShrink: 0,
                      backgroundColor: cfg.bg,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px',
                    }}>
                      {cfg.icon}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: '13px', fontWeight: 600, color: '#fff', marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</p>
                      <p style={{ fontSize: '11px', color: '#555', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.body}</p>
                    </div>
                    <p className="activity-time" style={{ fontSize: '11px', color: '#444', flexShrink: 0, marginLeft: '8px' }}>{formatTime(item.createdAt)}</p>
                  </div>
                );

                return item.link ? (
                  <Link key={item.id} href={item.link} style={{ textDecoration: 'none', display: 'block' }}>
                    {content}
                  </Link>
                ) : (
                  <div key={item.id}>{content}</div>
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
          .stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .bottom-grid { grid-template-columns: 1fr !important; }
          .dashboard-header { margin-bottom: 24px !important; }
          .activity-row { padding: 12px 16px !important; }
          .activity-header { padding: 16px !important; }
          .card-padded { padding: 20px !important; }
          .billing-banner { padding: 12px 16px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          .stats-grid { grid-template-columns: repeat(1, 1fr) !important; gap: 10px !important; }

          .stat-card { padding: 16px 16px 16px 25px !important; border-radius: 14px !important; }

          .stat-value { font-size: 24px !important; margin-left: 8px !important; }

          .stat-label { font-size: 11px !important; letter-spacing: 0.65px !important; margin-left: 8px !important; }

          /* Icon size + alignment */
          .stat-card > div:first-child {
          width: 42px !important;
          height: 42px !important;
          border-radius: 12px !important;
          margin-bottom: 12px !important; }

          .stat-card svg {
          width: 20px !important;
          height: 20px !important; }

          .dashboard-header h1 { font-size: 20px !important; }
          .dashboard-header p  { font-size: 13px !important; }
          .dashboard-header    { margin-bottom: 20px !important; }

          .billing-banner { flex-wrap: wrap !important; gap: 8px !important; }
          .billing-banner-cta { width: 100% !important; justify-content: flex-end !important; }

          .card-padded { padding: 16px !important; }
          .action-item { padding: 10px 12px !important; }
          .action-description { display: none !important; }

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
          .activity-header { padding: 14px 12px !important; }
        }
      `}</style>
    </Layout>
  );
}