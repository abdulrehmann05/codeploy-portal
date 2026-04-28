'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

interface Invite {
  id: string;
  email: string;
  used: boolean;
  createdAt: string;
  invitedByName: string;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

export default function AdminInviteClientPage() {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [inviteUrl, setInviteUrl] = useState('');
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loadingInvites, setLoadingInvites] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchInvites = async () => {
      try {
        const res = await fetch('/api/admin/invites');
        if (res.ok) {
          const data = await res.json();
          setInvites(data.invites || []);
        }
      } catch {
        console.error('Failed to fetch invites');
      } finally {
        setLoadingInvites(false);
      }
    };
    fetchInvites();
  }, []);

  const handleSendInvite = async () => {
    if (!email.trim()) {
      toast.error('Please enter an email address');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      toast.error('Please enter a valid email address');
      return;
    }

    setSending(true);
    setInviteUrl('');
    try {
      const res = await fetch('/api/admin/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setInviteUrl(data.inviteUrl);
        if (data.emailSent) {
          toast.success('Invite sent successfully!');
        } else {
          toast.success('Invite created! Copy the link below.');
        }
        setEmail('');
        const invitesRes = await fetch('/api/admin/invites');
        if (invitesRes.ok) {
          const invitesData = await invitesRes.json();
          setInvites(invitesData.invites || []);
        }
      } else {
        toast.error(data.error || 'Failed to send invite');
      }
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    toast.success('Link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const inputStyle = {
    width: '100%', padding: '11px 16px', borderRadius: '12px',
    fontSize: '14px', color: '#fff', backgroundColor: '#1A1A1A',
    border: '1px solid #2A2A2A', outline: 'none',
    boxSizing: 'border-box' as const, fontFamily: 'inherit',
    transition: 'border-color 0.15s',
  };

  return (
    <Layout>
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>

        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
          <button
            onClick={() => window.history.back()}
            style={{ fontSize: '13px', color: '#555', background: 'none', border: 'none', cursor: 'pointer', padding: 0, transition: 'color 0.15s' }}
            onMouseEnter={(e) => { e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = '#555'; }}
          >
            Clients
          </button>
          <svg width="12" height="12" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24">
            <path d="M8.25 4.5l7.5 7.5-7.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: '13px', color: '#fff' }}>Invite Client</span>
        </div>

        {/* Header */}
        <div className="invite-header" style={{ marginBottom: '28px' }}>
          <h1 className="invite-title" style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '4px' }}>
            Invite a Client
          </h1>
          <p style={{ fontSize: '14px', color: '#555' }}>
            Send an invite link to a client's email. They'll set up their own password.
          </p>
        </div>

        {/* Invite form card */}
        <div className="invite-card" style={{
          backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
          borderRadius: '20px', padding: '28px', marginBottom: '24px',
        }}>
          <label style={{
            fontSize: '12px', fontWeight: 700, color: '#616161',
            letterSpacing: '1px', textTransform: 'uppercase',
            display: 'block', marginBottom: '8px',
          }}>
            Client Email *
          </label>
          <div className="invite-input-row" style={{ display: 'flex', gap: '10px' }}>
            <input
              type="email"
              placeholder="client@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSendInvite(); }}
              style={inputStyle}
              onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
              onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
            />
            <button
              onClick={handleSendInvite}
              disabled={sending}
              className="invite-send-btn"
              style={{
                padding: '11px 24px', borderRadius: '12px', fontSize: '13px', fontWeight: 700,
                border: 'none', backgroundColor: sending ? '#c47d0e' : '#F9A619',
                color: '#212121', cursor: sending ? 'not-allowed' : 'pointer',
                whiteSpace: 'nowrap', transition: 'opacity 0.15s', flexShrink: 0,
                display: 'flex', alignItems: 'center', gap: '8px',
              }}
            >
              {sending ? (
                <>
                  <svg style={{ animation: 'spin 1s linear infinite' }} width="14" height="14" fill="none" viewBox="0 0 24 24">
                    <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                    <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Sending...
                </>
              ) : (
                <>
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Send Invite
                </>
              )}
            </button>
          </div>

          {/* Info note */}
          <div style={{
            marginTop: '14px', padding: '12px 14px',
            backgroundColor: 'rgba(249,166,25,0.05)', border: '1px solid rgba(249,166,25,0.1)',
            borderRadius: '10px', display: 'flex', alignItems: 'flex-start', gap: '8px',
          }}>
            <svg width="14" height="14" fill="none" stroke="#F9A619" strokeWidth="1.5" viewBox="0 0 24 24" style={{ flexShrink: 0, marginTop: '1px' }}>
              <path d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p style={{ fontSize: '12px', color: '#555', lineHeight: 1.6, margin: 0 }}>
              The invite link <strong style={{ color: '#757575' }}>never expires</strong> and remains valid until the client accepts it.
            </p>
          </div>
        </div>

        {/* Invite URL (shown after sending) */}
        {inviteUrl && (
          <div style={{
            backgroundColor: '#1A1A1A', border: '1px solid rgba(34,197,94,0.2)',
            borderRadius: '20px', padding: '24px', marginBottom: '24px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <div style={{
                width: '24px', height: '24px', borderRadius: '50%',
                backgroundColor: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="12" height="12" fill="none" stroke="#22C55E" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path d="M4.5 12.75l6 6 9-13.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <p style={{ fontSize: '14px', fontWeight: 700, color: '#22C55E' }}>Invite created!</p>
            </div>
            <p style={{ fontSize: '12px', color: '#555', marginBottom: '10px' }}>
              Copy and share this link with the client:
            </p>
            <div className="copy-row" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <div className="copy-url" style={{
                flex: 1, padding: '10px 14px', backgroundColor: '#212121',
                border: '1px solid #272727', borderRadius: '10px',
                fontSize: '12px', color: '#757575',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {inviteUrl}
              </div>
              <button
                onClick={handleCopy}
                className="copy-btn"
                style={{
                  padding: '10px 16px', borderRadius: '10px', fontSize: '12px', fontWeight: 600,
                  border: '1px solid #272727',
                  backgroundColor: copied ? 'rgba(34,197,94,0.1)' : 'transparent',
                  color: copied ? '#22C55E' : '#757575',
                  cursor: 'pointer', transition: 'all 0.15s', whiteSpace: 'nowrap',
                  display: 'flex', alignItems: 'center', gap: '6px',
                }}
              >
                {copied ? (
                  <>
                    <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path d="M4.5 12.75l6 6 9-13.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Copied!
                  </>
                ) : (
                  <>
                    <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Copy Link
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Previous invites */}
        <div style={{
          backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
          borderRadius: '20px', overflow: 'hidden',
        }}>
          <div className="invites-list-header" style={{ padding: '20px 24px', borderBottom: '1px solid #1E1E1E' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#fff', margin: 0 }}>Previous Invites</h2>
          </div>

          {loadingInvites ? (
            <div style={{ padding: '40px', textAlign: 'center' }}>
              <svg style={{ animation: 'spin 1s linear infinite', margin: '0 auto' }} width="20" height="20" fill="none" viewBox="0 0 24 24">
                <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
                <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          ) : invites.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center' }}>
              <p style={{ fontSize: '13px', color: '#444' }}>No invites sent yet.</p>
            </div>
          ) : (
            <div>
              {invites.map((invite, i) => {
                const statusLabel = invite.used ? 'Accepted' : 'Pending';
                const statusColor = invite.used ? '#22C55E' : '#F59E0B';
                const statusBg = invite.used ? 'rgba(34,197,94,0.1)' : 'rgba(245,158,11,0.1)';
                const statusBorder = invite.used ? 'rgba(34,197,94,0.2)' : 'rgba(245,158,11,0.2)';

                return (
                  <div
                    key={invite.id}
                    className="invite-row"
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '14px 24px', gap: '16px',
                      borderBottom: i < invites.length - 1 ? '1px solid #1E1E1E' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0,
                        backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.15)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <svg width="14" height="14" fill="none" stroke="#F9A619" strokeWidth="1.5" viewBox="0 0 24 24">
                          <path d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p className="invite-email" style={{ fontSize: '13px', fontWeight: 600, color: '#fff', marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {invite.email}
                        </p>
                        <p style={{ fontSize: '11px', color: '#444' }}>
                          Sent {formatDate(invite.createdAt)} · No expiry
                        </p>
                      </div>
                    </div>
                    <span style={{
                      fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px',
                      backgroundColor: statusBg, color: statusColor, border: `1px solid ${statusBorder}`,
                      flexShrink: 0,
                    }}>
                      {statusLabel}
                    </span>
                  </div>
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
          .invite-card { padding: 20px !important; }
          .invite-row { padding: 12px 16px !important; }
          .invites-list-header { padding: 16px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          /* Header */
          .invite-header { margin-bottom: 20px !important; }
          .invite-title { font-size: 20px !important; }

          /* Form card */
          .invite-card { padding: 16px !important; border-radius: 16px !important; margin-bottom: 16px !important; }

          /* Email input + button — stack vertically */
          .invite-input-row { flex-direction: column !important; gap: 8px !important; }
          .invite-send-btn { width: 100% !important; justify-content: center !important; padding: 12px !important; }

          /* Invite URL copy row — stack vertically */
          .copy-row { flex-direction: column !important; gap: 8px !important; align-items: stretch !important; }
          .copy-url { white-space: normal !important; word-break: break-all !important; font-size: 11px !important; }
          .copy-btn { width: 100% !important; justify-content: center !important; }

          /* Previous invites list */
          .invites-list-header { padding: 14px 16px !important; }
          .invite-row { padding: 12px 14px !important; gap: 10px !important; }
          .invite-email { font-size: 12px !important; }
        }
      `}</style>
    </Layout>
  );
}