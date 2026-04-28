'use client';

import Layout from '@/components/shared/Layout';
import Link from 'next/link';
import { useEffect, useState } from 'react';

interface Client {
  uid: string;
  name: string;
  email: string;
  company: string | null;
  status: 'active' | 'inactive';
  createdAt: string;
  lastLoginAt: string | null;
}

function StatusBadge({ status }: { status: 'active' | 'inactive' }) {
  return (
    <span style={{
      fontSize: '11px', fontWeight: 600,
      padding: '3px 10px', borderRadius: '20px',
      backgroundColor: status === 'active' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
      color: status === 'active' ? '#22C55E' : '#EF4444',
      border: `1px solid ${status === 'active' ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`,
    }}>
      {status === 'active' ? 'Active' : 'Inactive'}
    </span>
  );
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function AdminClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [filtered, setFiltered] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchClients = async () => {
      try {
        const res = await fetch('/api/admin/clients');
        if (res.ok) {
          const data = await res.json();
          setClients(data.clients);
          setFiltered(data.clients);
        }
      } catch {
        // clients remain empty
      } finally {
        setLoading(false);
      }
    };
    fetchClients();
  }, []);

  useEffect(() => {
    let result = clients;
    if (statusFilter !== 'all') {
      result = result.filter((c) => c.status === statusFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          (c.company && c.company.toLowerCase().includes(q))
      );
    }
    setFiltered(result);
  }, [search, statusFilter, clients]);

  return (
    <Layout>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
          <Link
            href="/admin"
            style={{ fontSize: '13px', color: '#555', textDecoration: 'none', transition: 'color 0.15s' }}
            onMouseEnter={(e) => { e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = '#555'; }}
          >
            Admin
          </Link>
          <svg width="12" height="12" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24">
            <path d="M8.25 4.5l7.5 7.5-7.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: '13px', color: '#fff' }}>Clients</span>
        </div>

        {/* Header */}
        <div className="page-header" style={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', marginBottom: '24px',
        }}>
          <div>
            <h1 className="page-title" style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '6px' }}>
              Clients
            </h1>
            <p style={{ fontSize: '14px', color: '#555' }}>
              {clients.length} client{clients.length !== 1 ? 's' : ''} total
            </p>
          </div>
          <Link
            href="/admin/clients/invite"
            className="invite-btn"
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '10px 18px', borderRadius: '12px',
              backgroundColor: '#F9A619', color: '#212121',
              fontSize: '13px', fontWeight: 700,
              textDecoration: 'none', transition: 'opacity 0.15s',
              whiteSpace: 'nowrap', flexShrink: 0,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.85'; }}
            onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
          >
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M12 4.5v15m7.5-7.5h-15" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="invite-label">Invite Client</span>
          </Link>
        </div>

        {/* Search + Filter bar */}
        <div className="filter-bar" style={{
          display: 'flex', alignItems: 'center', gap: '12px',
          marginBottom: '16px', flexWrap: 'wrap',
        }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
            <svg
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              width="15" height="15" fill="none" stroke="#444" strokeWidth="1.5" viewBox="0 0 24 24"
            >
              <path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <input
              type="text"
              placeholder="Search by name, email or company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%', paddingLeft: '38px', paddingRight: '16px',
                paddingTop: '10px', paddingBottom: '10px',
                borderRadius: '12px', fontSize: '13px', color: '#fff',
                backgroundColor: '#1A1A1A', border: '1px solid #272727',
                outline: 'none', boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Status filter */}
          <div className="filter-pills" style={{ display: 'flex', gap: '8px' }}>
            {(['all', 'active', 'inactive'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                style={{
                  padding: '9px 16px', borderRadius: '10px', fontSize: '12px',
                  fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s',
                  border: statusFilter === s ? '1px solid rgba(249,166,25,0.3)' : '1px solid #272727',
                  backgroundColor: statusFilter === s ? 'rgba(249,166,25,0.08)' : '#1A1A1A',
                  color: statusFilter === s ? '#F9A619' : '#555',
                  textTransform: 'capitalize',
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div style={{
          backgroundColor: '#1A1A1A',
          border: '1px solid #1E1E1E',
          borderRadius: '16px',
          overflow: 'hidden',
        }}>
          {/* Table header */}
          <div
            className="table-header table-row"
            style={{
              display: 'grid',
              gridTemplateColumns: '2fr 2fr 1.5fr 1fr 1fr 48px',
              padding: '12px 20px',
              borderBottom: '1px solid #1E1E1E',
              gap: '12px',
            }}
          >
            {['Client', 'Email', 'Company', 'Status', 'Joined', ''].map((h) => (
              <span key={h} style={{ fontSize: '11px', fontWeight: 700, color: '#444', textTransform: 'uppercase', letterSpacing: '1px' }}>
                {h}
              </span>
            ))}
          </div>

          {/* Loading */}
          {loading && (
            <div style={{ padding: '48px', textAlign: 'center' }}>
              <svg style={{ animation: 'spin 1s linear infinite', margin: '0 auto' }} width="24" height="24" fill="none" viewBox="0 0 24 24">
                <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
                <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          )}

          {/* Empty state */}
          {!loading && filtered.length === 0 && (
            <div style={{ padding: '48px', textAlign: 'center' }}>
              <svg width="32" height="32" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24" style={{ margin: '0 auto 12px' }}>
                <path d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p style={{ fontSize: '13px', color: '#555' }}>
                {search ? 'No clients match your search.' : 'No clients yet.'}
              </p>
            </div>
          )}

          {/* Rows */}
          {!loading && filtered.map((client, i) => (
            <div
              key={client.uid}
              className="table-row"
              style={{
                display: 'grid',
                gridTemplateColumns: '2fr 2fr 1.5fr 1fr 1fr 48px',
                padding: '14px 20px',
                borderBottom: i < filtered.length - 1 ? '1px solid #1E1E1E' : 'none',
                gap: '12px',
                alignItems: 'center',
                transition: 'background-color 0.15s',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.backgroundColor = '#1E1E1E'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.backgroundColor = 'transparent'; }}
              onClick={() => { window.location.href = `/admin/clients/${client.uid}`; }}
            >
              {/* Name + avatar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0,
                  backgroundColor: 'rgba(249,166,25,0.1)',
                  border: '1px solid rgba(249,166,25,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '11px', fontWeight: 700, color: '#F9A619',
                }}>
                  {getInitials(client.name)}
                </div>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{client.name}</span>
              </div>

              {/* Email */}
              <span className="col-email" style={{ fontSize: '13px', color: '#757575', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {client.email}
              </span>

              {/* Company */}
              <span className="col-company" style={{ fontSize: '13px', color: '#757575', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {client.company || '—'}
              </span>

              {/* Status */}
              <div className="col-status">
                <StatusBadge status={client.status} />
              </div>

              {/* Joined */}
              <span className="col-joined" style={{ fontSize: '12px', color: '#555' }}>
                {formatDate(client.createdAt)}
              </span>

              {/* Arrow */}
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <svg width="14" height="14" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24">
                  <path d="M8.25 4.5l7.5 7.5-7.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          ))}
        </div>

      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        /* ── Tablet (≤768px) ── */
        @media (max-width: 768px) {
          /* Show: Name, Status, Arrow — hide Email, Company, Joined */
          .table-header { display: none !important; }
          .table-row {
            grid-template-columns: 1fr auto 32px !important;
            gap: 10px !important;
            padding: 14px 16px !important;
          }
          .col-email { display: none !important; }
          .col-company { display: none !important; }
          .col-joined { display: none !important; }

          /* Filter bar wraps search full width, pills below */
          .filter-bar { flex-direction: column !important; align-items: stretch !important; gap: 10px !important; }
          .filter-pills { justify-content: flex-start !important; flex-wrap: wrap !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          .page-title { font-size: 20px !important; }

          /* Header: title left, button right — always on same row */
          .page-header { align-items: center !important; gap: 8px !important; }
          .invite-btn { padding: 8px 12px !important; border-radius: 10px !important; }
          .invite-label { font-size: 12px !important; }

          /* Cards feel more compact on small phones */
          .table-row { padding: 12px 14px !important; gap: 8px !important; }

          /* Filter pills wrap and shrink */
          .filter-pills button { padding: 7px 12px !important; font-size: 11px !important; }
        }
      `}</style>
    </Layout>
  );
}