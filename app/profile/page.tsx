'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

interface User {
  id: string;
  name: string;
  email: string;
  company: string | null;
  phone: string | null;
  role: string;
  createdAt: string;
  lastLoginAt: string | null;
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  });
}

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'profile' | 'security'>('profile');

  // Profile form
  const [profileForm, setProfileForm] = useState({ name: '', company: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileDirty, setProfileDirty] = useState(false);

  // Password form
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setProfileForm({
            name: data.user.name || '',
            company: data.user.company || '',
            phone: data.user.phone || '',
          });
        }
      } catch {
        console.error('Failed to fetch user');
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  const handleProfileChange = (field: string, value: string) => {
    setProfileForm((prev) => ({ ...prev, [field]: value }));
    setProfileDirty(true);
  };

  const handleSaveProfile = async () => {
    if (!profileForm.name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
        setProfileDirty(false);
        toast.success('Profile updated!');
      } else {
        toast.error(data.error || 'Failed to update profile');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwordForm.currentPassword) {
      toast.error('Please enter your current password');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        toast.success('Password changed successfully!');
      } else {
        toast.error(data.error || 'Failed to change password');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setSavingPassword(false);
    }
  };

  const inputStyle = {
    width: '100%', padding: '10px 14px', borderRadius: '10px',
    fontSize: '14px', color: '#fff', backgroundColor: '#212121',
    border: '1px solid #2A2A2A', outline: 'none',
    boxSizing: 'border-box' as const, fontFamily: 'inherit',
    transition: 'border-color 0.15s',
  };

  const labelStyle = {
    fontSize: '11px', fontWeight: 700 as const, letterSpacing: '1.5px',
    textTransform: 'uppercase' as const, color: '#616161',
    marginBottom: '6px', display: 'block' as const,
  };

  const TABS = [
    { key: 'profile', label: 'Profile Info' },
    { key: 'security', label: 'Security' },
  ];

  if (loading) {
    return (
      <Layout>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '400px' }}>
          <svg style={{ animation: 'spin 1s linear infinite' }} width="24" height="24" fill="none" viewBox="0 0 24 24">
            <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
            <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        </div>
      </Layout>
    );
  }

  if (!user) return null;

  return (
    <Layout>
      <div style={{ maxWidth: '640px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '28px' }} className="page-header">
          <h1 className="page-title" style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '4px' }}>
            Profile
          </h1>
          <p className="page-subtitle" style={{ fontSize: '14px', color: '#555' }}>Manage your account details and security.</p>
        </div>

        {/* Avatar + info card */}
        <div className="avatar-card" style={{
          backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
          borderRadius: '20px', padding: '24px', marginBottom: '20px',
          display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap',
        }}>
          {/* Avatar */}
          <div className="avatar" style={{
            width: '64px', height: '64px', borderRadius: '18px', flexShrink: 0,
            backgroundColor: 'rgba(249,166,25,0.1)', border: '2px solid rgba(249,166,25,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '22px', fontWeight: 900, color: '#F9A619',
          }}>
            {getInitials(user.name)}
          </div>

          {/* Name + email + badges */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: '18px', fontWeight: 900, color: '#fff', marginBottom: '3px' }}>{user.name}</p>
            <p style={{ fontSize: '13px', color: '#555', marginBottom: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{
                fontSize: '11px', fontWeight: 600, padding: '2px 10px', borderRadius: '20px',
                backgroundColor: 'rgba(34,197,94,0.1)', color: '#22C55E',
                border: '1px solid rgba(34,197,94,0.2)',
              }}>
                Active
              </span>
              <span style={{
                fontSize: '11px', fontWeight: 600, padding: '2px 10px', borderRadius: '20px',
                backgroundColor: 'rgba(249,166,25,0.08)', color: '#F9A619',
                border: '1px solid rgba(249,166,25,0.15)', textTransform: 'capitalize',
              }}>
                {user.role}
              </span>
            </div>
          </div>

          {/* Dates — right-aligned on desktop, left-aligned when wrapped on mobile */}
          <div className="avatar-dates" style={{ textAlign: 'right', flexShrink: 0 }}>
            <p style={{ fontSize: '11px', color: '#444', marginBottom: '3px' }}>Member since</p>
            <p style={{ fontSize: '13px', color: '#555', fontWeight: 500 }}>{formatDate(user.createdAt)}</p>
            {user.lastLoginAt && (
              <>
                <p style={{ fontSize: '11px', color: '#444', marginTop: '8px', marginBottom: '3px' }}>Last login</p>
                <p style={{ fontSize: '13px', color: '#555' }}>{formatDate(user.lastLoginAt)}</p>
              </>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', borderBottom: '1px solid #1E1E1E' }}>
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              style={{
                padding: '8px 16px', fontSize: '13px',
                fontWeight: activeTab === tab.key ? 700 : 400,
                color: activeTab === tab.key ? '#F9A619' : '#555',
                background: 'none', border: 'none', cursor: 'pointer',
                borderBottom: activeTab === tab.key ? '2px solid #F9A619' : '2px solid transparent',
                marginBottom: '-1px', transition: 'all 0.15s',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="form-card" style={{
            backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
            borderRadius: '20px', padding: '28px',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>

              {/* Email (readonly) */}
              <div>
                <label style={labelStyle}>Email Address</label>
                <div style={{
                  ...inputStyle, display: 'flex', alignItems: 'center', gap: '10px',
                  opacity: 0.6, cursor: 'not-allowed',
                }}>
                  <svg width="14" height="14" fill="none" stroke="#555" strokeWidth="1.5" viewBox="0 0 24 24">
                    <path d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span style={{ fontSize: '14px', color: '#555', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</span>
                </div>
                <p style={{ fontSize: '11px', color: '#444', marginTop: '5px' }}>Email cannot be changed. Contact Codeploy if needed.</p>
              </div>

              {/* Full Name */}
              <div>
                <label style={labelStyle}>Full Name</label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => handleProfileChange('name', e.target.value)}
                  style={inputStyle}
                  onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                />
              </div>

              {/* Company */}
              <div>
                <label style={labelStyle}>Company <span style={{ color: '#444', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
                <input
                  type="text"
                  placeholder="Your company name"
                  value={profileForm.company}
                  onChange={(e) => handleProfileChange('company', e.target.value)}
                  style={inputStyle}
                  onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                />
              </div>

              {/* Phone */}
              <div>
                <label style={labelStyle}>Phone <span style={{ color: '#444', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span></label>
                <input
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={profileForm.phone}
                  onChange={(e) => handleProfileChange('phone', e.target.value)}
                  style={inputStyle}
                  onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                />
              </div>

              {/* Save button */}
              <div className="form-actions" style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '8px' }}>
                <button
                  className="save-btn"
                  onClick={handleSaveProfile}
                  disabled={savingProfile || !profileDirty}
                  style={{
                    padding: '10px 24px', borderRadius: '12px', fontSize: '13px', fontWeight: 700,
                    border: 'none',
                    backgroundColor: !profileDirty ? '#2A2A2A' : savingProfile ? '#c47d0e' : '#F9A619',
                    color: !profileDirty ? '#555' : '#212121',
                    cursor: savingProfile || !profileDirty ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SECURITY TAB */}
        {activeTab === 'security' && (
          <div className="form-card" style={{
            backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
            borderRadius: '20px', padding: '28px',
          }}>
            <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#fff', marginBottom: '4px' }}>Change Password</h2>
            <p style={{ fontSize: '13px', color: '#555', marginBottom: '20px' }}>
              Make sure your new password is at least 8 characters long.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>

              {/* Current Password */}
              <div>
                <label style={labelStyle}>Current Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    style={{ ...inputStyle, paddingRight: '44px' }}
                    onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                    onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                  />
                  <button type="button" onClick={() => setShowCurrent(!showCurrent)}
                    style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#555', padding: 0 }}>
                    {showCurrent ? (
                      <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label style={labelStyle}>New Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showNew ? 'text' : 'password'}
                    placeholder="Min. 8 characters"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    style={{ ...inputStyle, paddingRight: '44px' }}
                    onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                    onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                  />
                  <button type="button" onClick={() => setShowNew(!showNew)}
                    style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#555', padding: 0 }}>
                    {showNew ? (
                      <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                </div>
                {/* Password strength indicator */}
                {passwordForm.newPassword && (
                  <div style={{ marginTop: '6px' }}>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {[1, 2, 3, 4].map((level) => {
                        const strength = passwordForm.newPassword.length >= 12 ? 4
                          : passwordForm.newPassword.length >= 10 ? 3
                          : passwordForm.newPassword.length >= 8 ? 2 : 1;
                        const color = strength >= 3 ? '#22C55E' : strength === 2 ? '#F9A619' : '#EF4444';
                        return (
                          <div key={level} style={{
                            flex: 1, height: '3px', borderRadius: '2px',
                            backgroundColor: level <= strength ? color : '#2A2A2A',
                            transition: 'background-color 0.2s',
                          }} />
                        );
                      })}
                    </div>
                    <p style={{ fontSize: '11px', color: '#555', marginTop: '4px' }}>
                      {passwordForm.newPassword.length >= 12 ? 'Strong password' :
                        passwordForm.newPassword.length >= 10 ? 'Good password' :
                        passwordForm.newPassword.length >= 8 ? 'Acceptable password' : 'Password too short'}
                    </p>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label style={labelStyle}>Confirm New Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    placeholder="Re-enter new password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    style={{
                      ...inputStyle, paddingRight: '44px',
                      borderColor: passwordForm.confirmPassword && passwordForm.confirmPassword !== passwordForm.newPassword ? '#EF4444' : '#2A2A2A',
                    }}
                    onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                    onBlur={(e) => {
                      e.target.style.borderColor = passwordForm.confirmPassword && passwordForm.confirmPassword !== passwordForm.newPassword ? '#EF4444' : '#2A2A2A';
                    }}
                  />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                    style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#555', padding: 0 }}>
                    {showConfirm ? (
                      <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                </div>
                {passwordForm.confirmPassword && passwordForm.confirmPassword !== passwordForm.newPassword && (
                  <p style={{ fontSize: '11px', color: '#EF4444', marginTop: '5px' }}>Passwords do not match</p>
                )}
              </div>

              {/* Save button */}
              <div className="form-actions" style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '8px' }}>
                <button
                  className="save-btn"
                  onClick={handleChangePassword}
                  disabled={savingPassword}
                  style={{
                    padding: '10px 24px', borderRadius: '12px', fontSize: '13px', fontWeight: 700,
                    border: 'none',
                    backgroundColor: savingPassword ? '#c47d0e' : '#F9A619',
                    color: '#212121',
                    cursor: savingPassword ? 'not-allowed' : 'pointer',
                  }}
                >
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        input::placeholder { color: #333; }

        /* ── Tablet (≤768px) ── */
        @media (max-width: 768px) {
          .page-header  { margin-bottom: 20px !important; }
          .avatar-card  { padding: 20px !important; gap: 16px !important; }
          .form-card    { padding: 24px 20px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          /* Header */
          .page-header   { margin-bottom: 16px !important; }
          .page-title    { font-size: 22px !important; }
          .page-subtitle { font-size: 13px !important; }

          /* Avatar card — tighter, dates shift left when row wraps */
          .avatar-card  { padding: 16px !important; gap: 14px !important; border-radius: 16px !important; }
          .avatar       { width: 52px !important; height: 52px !important; border-radius: 14px !important; font-size: 18px !important; }
          .avatar-dates {
    width: 100% !important;
    margin-top: 10px !important;
    padding-top: 10px !important;
    border-top: 1px solid #1E1E1E !important;

    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 8px 16px !important;

    text-align: left !important;
  }

  .avatar-dates p {
    margin: 0 !important;
  }

  /* Make labels smaller + consistent */
  .avatar-dates p:nth-child(1),
  .avatar-dates p:nth-child(3) {
    font-size: 13px !important;
    color: #444 !important;
  }

  /* Make values stronger */
  .avatar-dates p:nth-child(2),
  .avatar-dates p:nth-child(4) {
    font-size: 13px !important;
    color: #444 !important;
    font-weight: 500 !important;
  }

          /* Form card */
          .form-card { padding: 20px 16px !important; border-radius: 16px !important; }

          /* Save buttons — full width on phone for easy tapping */
          .form-actions { justify-content: stretch !important; }
          .save-btn     { width: 100% !important; padding: 12px 24px !important; border-radius: 12px !important; }
        }
      `}</style>
    </Layout>
  );
}