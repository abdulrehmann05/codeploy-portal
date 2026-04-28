'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useNotifications } from '@/hooks/useNotifications';

interface NavbarProps {
  user: {
    name: string;
    email: string;
    role: string;
  } | null;
  onMobileMenuClick?: () => void;
}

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

const NOTIFICATION_ICONS: Record<string, { icon: string; color: string; bg: string }> = {
  new_invoice: { icon: '🧾', color: '#F9A619', bg: 'rgba(249,166,25,0.1)' },
  request_status: { icon: '📋', color: '#3B82F6', bg: 'rgba(59,130,246,0.1)' },
  new_message: { icon: '💬', color: '#22C55E', bg: 'rgba(34,197,94,0.1)' },
  new_request: { icon: '📥', color: '#8B5CF6', bg: 'rgba(139,92,246,0.1)' },
  payment_submitted: { icon: '💳', color: '#F9A619', bg: 'rgba(249,166,25,0.1)' },
};

export default function Navbar({ user, onMobileMenuClick }: NavbarProps) {
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const { notifications, unreadCount, loading: notifLoading, markAllRead } = useNotifications();

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/login';
    } catch {
      setSigningOut(false);
    }
  };

  const handleNotifClick = (notif: { link: string | null; id: string }) => {
    setNotifOpen(false);
    if (notif.link) router.push(notif.link);
  };

  const handleBellClick = () => {
    setNotifOpen((prev) => {
      const opening = !prev;
      if (opening && unreadCount > 0) markAllRead();
      return opening;
    });
    setDropdownOpen(false);
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  return (
    <header
      style={{
        height: '60px',
        backgroundColor: '#161616',
        borderBottom: '1px solid #1E1E1E',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        position: 'fixed',
        top: 0, right: 0, left: '240px',
        zIndex: 30,
      }}
      className="navbar-header"
    >
      {/* Left — mobile menu + logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button
          className="mobile-menu-btn"
          style={{
            display: 'none', alignItems: 'center', justifyContent: 'center',
            width: '36px', height: '36px', borderRadius: '8px',
            border: '1px solid #272727', backgroundColor: 'transparent',
            color: '#757575', cursor: 'pointer', flexShrink: 0,
          }}
          onClick={onMobileMenuClick}
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
            <path d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="mobile-logo-nav" style={{ display: 'none', alignItems: 'center', gap: '8px' }}>
          <img
            src="/logo.png"
            alt="Codeploy"
            style={{ width: '28px', height: '28px', borderRadius: '7px' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
          <span style={{ fontWeight: 700, fontSize: '14px', color: '#fff' }}>Codeploy</span>
        </div>
      </div>

      {/* Right — Notifications + User menu */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>

        {/* ── Notifications bell ── */}
        <div ref={notifRef} style={{ position: 'relative' }}>
          <button
            onClick={handleBellClick}
            style={{
              width: '36px', height: '36px', borderRadius: '10px',
              border: '1px solid #1E1E1E', backgroundColor: notifOpen ? '#1E1E1E' : 'transparent',
              color: notifOpen ? '#fff' : '#555', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              position: 'relative', transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#1E1E1E'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={(e) => { if (!notifOpen) { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#555'; } }}
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {/* Unread badge */}
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: '5px', right: '5px',
                minWidth: '16px', height: '16px', borderRadius: '8px',
                backgroundColor: '#F9A619', border: '2px solid #161616',
                fontSize: '9px', fontWeight: 800, color: '#121212',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '0 3px', lineHeight: 1,
              }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications dropdown */}
          {notifOpen && (
            <div
              className="notif-dropdown"
              style={{
                position: 'absolute', top: 'calc(100% + 8px)', right: 0,
                width: '320px', backgroundColor: '#1A1A1A',
                border: '1px solid #272727', borderRadius: '16px',
                overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.4)', zIndex: 50,
              }}
            >
              {/* Header */}
              <div style={{
                padding: '14px 16px', borderBottom: '1px solid #222',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
                <p style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>Notifications</p>
                {notifications.some((n) => !n.read) && (
                  <button
                    onClick={markAllRead}
                    style={{
                      background: 'none', border: 'none', fontSize: '11px',
                      color: '#F9A619', cursor: 'pointer', padding: 0, fontFamily: 'inherit',
                    }}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {/* List */}
              <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
                {notifLoading ? (
                  <div style={{ padding: '32px', display: 'flex', justifyContent: 'center' }}>
                    <svg style={{ animation: 'spin 1s linear infinite' }} width="18" height="18" fill="none" viewBox="0 0 24 24">
                      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
                      <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  </div>
                ) : notifications.length === 0 ? (
                  <div style={{ padding: '40px 24px', textAlign: 'center' }}>
                    <div style={{
                      width: '40px', height: '40px', borderRadius: '12px',
                      backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.15)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      margin: '0 auto 12px',
                    }}>
                      <svg width="18" height="18" fill="none" stroke="#F9A619" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <p style={{ fontSize: '13px', fontWeight: 600, color: '#fff', marginBottom: '4px' }}>All caught up</p>
                    <p style={{ fontSize: '12px', color: '#444' }}>No notifications yet.</p>
                  </div>
                ) : (
                  notifications.map((notif, i) => {
                    const cfg = NOTIFICATION_ICONS[notif.type] || NOTIFICATION_ICONS.new_message;
                    return (
                      <div
                        key={notif.id}
                        onClick={() => handleNotifClick(notif)}
                        style={{
                          display: 'flex', alignItems: 'flex-start', gap: '10px',
                          padding: '12px 16px', cursor: notif.link ? 'pointer' : 'default',
                          backgroundColor: !notif.read ? 'rgba(249,166,25,0.03)' : 'transparent',
                          borderBottom: i < notifications.length - 1 ? '1px solid #1E1E1E' : 'none',
                          transition: 'background-color 0.15s',
                        }}
                        onMouseEnter={(e) => { if (notif.link) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = !notif.read ? 'rgba(249,166,25,0.03)' : 'transparent'; }}
                      >
                        <div style={{
                          width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0,
                          backgroundColor: cfg.bg,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '14px',
                        }}>
                          {cfg.icon}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                            <p style={{
                              fontSize: '12px', fontWeight: notif.read ? 500 : 700,
                              color: notif.read ? '#9E9E9E' : '#fff',
                              lineHeight: 1.4,
                            }}>
                              {notif.title}
                            </p>
                            {!notif.read && (
                              <div style={{
                                width: '6px', height: '6px', borderRadius: '50%',
                                backgroundColor: '#F9A619', flexShrink: 0, marginTop: '4px',
                              }} />
                            )}
                          </div>
                          <p style={{ fontSize: '11px', color: '#555', marginTop: '2px', lineHeight: 1.4 }}>
                            {notif.body}
                          </p>
                          <p style={{ fontSize: '10px', color: '#444', marginTop: '4px' }}>
                            {formatTime(notif.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── User avatar dropdown ── */}
        <div ref={dropdownRef} style={{ position: 'relative' }}>
          <button
            onClick={() => { setDropdownOpen(!dropdownOpen); setNotifOpen(false); }}
            className="user-menu-btn"
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '5px 10px 5px 6px', borderRadius: '10px',
              border: '1px solid #1E1E1E',
              backgroundColor: dropdownOpen ? '#1E1E1E' : 'transparent',
              cursor: 'pointer', transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => { if (!dropdownOpen) e.currentTarget.style.backgroundColor = '#1A1A1A'; }}
            onMouseLeave={(e) => { if (!dropdownOpen) e.currentTarget.style.backgroundColor = 'transparent'; }}
          >
            <div style={{
              width: '28px', height: '28px', borderRadius: '8px',
              backgroundColor: 'rgba(249,166,25,0.15)', border: '1px solid rgba(249,166,25,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '11px', fontWeight: 700, color: '#F9A619', flexShrink: 0,
            }}>
              {initials}
            </div>
            <div className="user-menu-text" style={{ textAlign: 'left' }}>
              <p style={{ fontSize: '12px', fontWeight: 600, color: '#fff', lineHeight: 1 }}>
                {user?.name?.split(' ')[0] || 'User'}
              </p>
              <p style={{ fontSize: '10px', color: '#555', marginTop: '2px', lineHeight: 1, textTransform: 'capitalize' }}>
                {user?.role || 'client'}
              </p>
            </div>
            <svg
              className="user-menu-chevron"
              width="12" height="12" fill="none" stroke="#555" strokeWidth="1.5" viewBox="0 0 24 24"
              style={{ transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.15s' }}
            >
              <path d="M19.5 8.25l-7.5 7.5-7.5-7.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {dropdownOpen && (
            <div style={{
              position: 'absolute', top: 'calc(100% + 8px)', right: 0,
              width: '200px', backgroundColor: '#1A1A1A',
              border: '1px solid #272727', borderRadius: '12px',
              overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.4)', zIndex: 50,
            }}>
              <div style={{ padding: '12px 14px', borderBottom: '1px solid #222' }}>
                <p style={{ fontSize: '13px', fontWeight: 600, color: '#fff' }}>{user?.name}</p>
                <p style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>{user?.email}</p>
              </div>

              <div style={{ padding: '6px' }}>
                {user?.role !== 'admin' && (
                  <>
                    <a href="/profile" style={{
                      display: 'flex', alignItems: 'center', gap: '8px',
                      padding: '8px 10px', borderRadius: '8px',
                      fontSize: '13px', color: '#9E9E9E', textDecoration: 'none',
                      transition: 'all 0.15s',
                    }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#222'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#9E9E9E'; }}
                    >
                      <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Profile
                    </a>
                    <div style={{ height: '1px', backgroundColor: '#222', margin: '4px 0' }} />
                  </>
                )}

                <button
                  onClick={handleSignOut}
                  disabled={signingOut}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '8px 10px', borderRadius: '8px', width: '100%',
                    fontSize: '13px', color: '#EF4444',
                    backgroundColor: 'transparent', border: 'none', cursor: 'pointer',
                    transition: 'all 0.15s', opacity: signingOut ? 0.6 : 1, fontFamily: 'inherit',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(239,68,68,0.08)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                    <path d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {signingOut ? 'Signing out...' : 'Sign out'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        @media (max-width: 1023px) {
          .navbar-header { left: 0 !important; padding: 0 16px !important; }
          .mobile-menu-btn { display: flex !important; }
          .mobile-logo-nav { display: flex !important; }
        }

        /* ── Tablet: slightly taller header + larger logo/text ── */
        @media (max-width: 768px) {
          .navbar-header { height: 66px !important; padding: 0 16px !important; }
          .mobile-menu-btn { width: 40px !important; height: 40px !important; }
          .mobile-logo-nav img { width: 32px !important; height: 32px !important; border-radius: 8px !important; }
          .mobile-logo-nav span { font-size: 16px !important; }
          .notif-dropdown {
            width: calc(100vw - 32px) !important;
            max-width: 320px !important;
            right: -8px !important;
          }
        }

        /* ── Phone: keep the taller header, icon-only user button ── */
        @media (max-width: 480px) {
          .navbar-header { height: 68px !important; padding: 0 14px !important; }
          .mobile-logo-nav img { width: 35px !important; height: 33px !important; }
          .mobile-logo-nav span { font-size: 18px !important; }
          .user-menu-text { display: none !important; }
          .user-menu-chevron { display: none !important; }
          .user-menu-btn { padding: 6px 6px !important; }
          .notif-dropdown {
            width: calc(100vw - 24px) !important;
            right: -46px !important;
          }
        }

        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2A2A2A; border-radius: 4px; }
      `}</style>
    </header>
  );
}