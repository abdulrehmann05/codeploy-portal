'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

interface User {
  name: string;
  email: string;
  role: string;
}

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          window.location.href = '/login';
          return;
        }
        const data = await res.json();
        setUser(data.user);
      } catch {
        window.location.href = '/login';
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [router]);

  // Lock body scroll when mobile sidebar is open
  useEffect(() => {
    if (mobileSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileSidebarOpen]);

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: '#121212',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
          <svg
            style={{ animation: 'spin 1s linear infinite' }}
            width="32" height="32" fill="none" viewBox="0 0 24 24"
          >
            <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
            <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p style={{ color: '#555', fontSize: '14px' }}>Loading your portal...</p>
        </div>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        backgroundColor: '#121212',
        fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
        overflowX: 'hidden',
      }}
    >
      {/* ── Desktop Sidebar ── */}
      <Sidebar role={user?.role} />

      {/* ── Mobile Sidebar overlay (backdrop) ── */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          style={{
            display: 'none',
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            zIndex: 49,
            backdropFilter: 'blur(2px)',
          }}
          className="mobile-overlay"
        />
      )}

      {/* ── Mobile Sidebar drawer ── */}
      <div
        className="mobile-sidebar-drawer"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 50,
          transform: mobileSidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.25s ease',
          display: 'none',
        }}
      >
        <Sidebar
          role={user?.role}
          isMobile
          onClose={() => setMobileSidebarOpen(false)}
        />
      </div>

      {/* ── Main area ── */}
      <div
        className="main-area"
        style={{
          flex: 1,
          marginLeft: '240px',
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          minWidth: 0,
          maxWidth: '100%',
        }}
      >
        <Navbar user={user} onMobileMenuClick={() => setMobileSidebarOpen(true)} />

        <main
          className="main-content"
          style={{
            flex: 1,
            marginTop: '60px',
            padding: '32px',
            overflowX: 'hidden',
            overflowY: 'auto',
            boxSizing: 'border-box',
            width: '100%',
          }}
        >
          {children}
        </main>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        /* Prevent any child from blowing out the layout */
        .main-content * {
          box-sizing: border-box;
        }

        @media (max-width: 1023px) {
          .main-area { margin-left: 0 !important; }
          .main-content { padding: 24px 20px !important; }
          .mobile-sidebar-drawer { display: block !important; }
          .mobile-overlay { display: block !important; }
        }

        /* ── Tablet: match navbar height of 66px ── */
        @media (max-width: 768px) {
          .main-content { padding: 20px 14px !important; margin-top: 66px !important; }
        }

        /* ── Phone: match navbar height of 64px ── */
        @media (max-width: 480px) {
          .main-content { padding: 14px 12px !important; margin-top: 64px !important; }
        }
      `}</style>
    </div>
  );
}