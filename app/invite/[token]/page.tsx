'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

export default function InvitePage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;

  const [validating, setValidating] = useState(true);
  const [valid, setValid] = useState(false);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    company: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Validate token on mount
  useEffect(() => {
    const validateToken = async () => {
      try {
        const res = await fetch(`/api/invite/${token}`);
        const data = await res.json();
        if (res.ok && data.valid) {
          setValid(true);
          setEmail(data.email);
        } else {
          setError(data.error || 'Invalid invite link');
        }
      } catch {
        setError('Something went wrong. Please try again.');
      } finally {
        setValidating(false);
      }
    };
    validateToken();
  }, [token]);

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      toast.error('Please enter your full name');
      return;
    }
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/invite/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          company: form.company.trim(),
          password: form.password,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Account created! Please log in.');
        setTimeout(() => router.push('/login'), 1500);
      } else {
        toast.error(data.error || 'Failed to create account');
      }
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '12px 16px',
    borderRadius: '12px',
    fontSize: '14px',
    color: '#fff',
    backgroundColor: '#1A1A1A',
    border: '1px solid #2A2A2A',
    outline: 'none',
    boxSizing: 'border-box' as const,
    fontFamily: 'inherit',
    transition: 'border-color 0.15s',
  };

  const labelStyle = {
    fontSize: '12px',
    fontWeight: 600 as const,
    color: '#616161',
    letterSpacing: '0.5px',
    marginBottom: '6px',
    display: 'block' as const,
  };

  // Loading state
  if (validating) {
    return (
      <div style={{
        minHeight: '100vh', backgroundColor: '#121212',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg style={{ animation: 'spin 1s linear infinite' }} width="28" height="28" fill="none" viewBox="0 0 24 24">
          <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
          <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Invalid/expired token state
  if (!valid) {
    return (
      <div style={{
        minHeight: '100vh', backgroundColor: '#121212',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '20px',
      }}>
        <div style={{
          backgroundColor: '#1A1A1A', border: '1px solid #272727',
          borderRadius: '20px', padding: '48px 40px',
          maxWidth: '420px', width: '100%', textAlign: 'center',
        }}>
          <div style={{
            width: '56px', height: '56px', borderRadius: '16px',
            backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 20px',
          }}>
            <svg width="24" height="24" fill="none" stroke="#EF4444" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h1 style={{ fontSize: '20px', fontWeight: 900, color: '#fff', marginBottom: '8px' }}>
            Invalid Invite Link
          </h1>
          <p style={{ fontSize: '14px', color: '#555', lineHeight: 1.6, marginBottom: '24px' }}>
            {error}
          </p>
          <p style={{ fontSize: '13px', color: '#444' }}>
            Please contact the Codeploy team for a new invite link.
          </p>
        </div>
      </div>
    );
  }

  // Valid token — show signup form
  return (
    <div style={{
      minHeight: '100vh', backgroundColor: '#121212',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '40px 20px',
    }}>
      <div style={{ width: '100%', maxWidth: '460px' }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ position: 'relative', width: '48px', height: '48px', margin: '0 auto 16px' }}>
            <img
              src="/logo.png"
              alt="Codeploy"
              style={{ width: '48px', height: '48px', borderRadius: '14px', display: 'block' }}
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const fallback = target.nextSibling as HTMLElement;
                if (fallback) fallback.style.display = 'flex';
              }}
            />
            <div style={{
              width: '48px', height: '48px', borderRadius: '14px',
              backgroundColor: '#F9A619', display: 'none', alignItems: 'center',
              justifyContent: 'center', fontWeight: 900, fontSize: '20px', color: '#121212',
              position: 'absolute', top: 0, left: 0,
            }}>
              C
            </div>
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '6px' }}>
            Welcome to Codeploy
          </h1>
          <p style={{ fontSize: '14px', color: '#555' }}>
            Set up your account to get started
          </p>
        </div>

        {/* Card */}
        <div style={{
          backgroundColor: '#1A1A1A', border: '1px solid #272727',
          borderRadius: '20px', padding: '32px',
        }}>

          {/* Email (pre-filled, readonly) */}
          <div style={{
            backgroundColor: 'rgba(249,166,25,0.05)',
            border: '1px solid rgba(249,166,25,0.15)',
            borderRadius: '12px', padding: '14px 16px',
            marginBottom: '24px',
            display: 'flex', alignItems: 'center', gap: '10px',
          }}>
            <svg width="16" height="16" fill="none" stroke="#F9A619" strokeWidth="1.5" viewBox="0 0 24 24">
              <path d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div>
              <p style={{ fontSize: '11px', color: '#555', marginBottom: '2px' }}>Invited email</p>
              <p style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>{email}</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Full Name */}
            <div>
              <label style={labelStyle}>Full Name *</label>
              <input
                type="text"
                placeholder="John Smith"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                style={inputStyle}
                onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
              />
            </div>

            {/* Company */}
            <div>
              <label style={labelStyle}>
                Company <span style={{ color: '#444', fontWeight: 400 }}>(optional)</span>
              </label>
              <input
                type="text"
                placeholder="Your company name"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                style={inputStyle}
                onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
              />
            </div>

            {/* Password */}
            <div>
              <label style={labelStyle}>Password *</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min. 8 characters"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  style={{ ...inputStyle, paddingRight: '44px' }}
                  onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: '#555', padding: 0,
                  }}
                >
                  {showPassword ? (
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

            {/* Confirm Password */}
            <div>
              <label style={labelStyle}>Confirm Password *</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  style={{ ...inputStyle, paddingRight: '44px' }}
                  onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  style={{
                    position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: '#555', padding: 0,
                  }}
                >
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
            </div>

            {/* Submit */}
            <button
              onClick={handleSubmit}
              disabled={submitting}
              style={{
                width: '100%', padding: '13px',
                borderRadius: '12px', fontSize: '14px', fontWeight: 700,
                border: 'none',
                backgroundColor: submitting ? '#c47d0e' : '#F9A619',
                color: '#212121',
                cursor: submitting ? 'not-allowed' : 'pointer',
                marginTop: '8px', transition: 'opacity 0.15s',
              }}
            >
              {submitting ? 'Creating Account...' : 'Create Account →'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <p style={{ textAlign: 'center', fontSize: '12px', color: '#444', marginTop: '20px' }}>
          Already have an account?{' '}
          <a href="/login" style={{ color: '#F9A619', textDecoration: 'none', fontWeight: 600 }}>
            Sign in
          </a>
        </p>

      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}