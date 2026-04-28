'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

interface ForgotForm {
  email: string;
}

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<ForgotForm>();

  const onSubmit = async (data: ForgotForm) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.email }),
      });
      const result = await res.json();
      if (!res.ok) {
        toast.error(result.error || 'Something went wrong');
        return;
      }
      setSent(true);
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#121212',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 24px',
      fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
    }}>
      <div style={{ width: '100%', maxWidth: '360px' }}>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '40px' }}>
          <img
            src="/logo.png"
            alt="Codeploy"
            style={{ width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0 }}
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              const fallback = target.nextSibling as HTMLElement;
              if (fallback) fallback.style.display = 'flex';
            }}
          />
          <div style={{
            width: '36px', height: '36px', borderRadius: '10px',
            backgroundColor: '#F9A619', display: 'none',
            alignItems: 'center', justifyContent: 'center',
            fontWeight: 900, fontSize: '16px', color: '#121212', flexShrink: 0,
          }}>
            C
          </div>
          <span style={{ fontWeight: 700, fontSize: '16px', color: '#fff', letterSpacing: '-0.3px' }}>
            Codeploy
          </span>
        </div>

        {!sent ? (
          <>
            {/* Heading */}
            <div style={{ marginBottom: '32px' }}>
              <h1 style={{ fontSize: '28px', fontWeight: 900, color: '#fff', marginBottom: '6px', letterSpacing: '-0.5px' }}>
                Forgot password?
              </h1>
              <p style={{ fontSize: '14px', color: '#555', lineHeight: 1.6 }}>
                Enter your email and we'll send you a reset link.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

              {/* Email */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                <label style={{
                  fontSize: '11px', fontWeight: 700, letterSpacing: '1.5px',
                  textTransform: 'uppercase', color: '#616161',
                }}>
                  Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <svg
                    style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                    width="15" height="15" fill="none" stroke="#444" strokeWidth="1.5" viewBox="0 0 24 24"
                  >
                    <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <input
                    {...register('email', {
                      required: 'Email is required',
                      pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email address' },
                    })}
                    type="email"
                    placeholder="you@company.com"
                    autoComplete="email"
                    style={{
                      width: '100%', paddingLeft: '40px', paddingRight: '16px',
                      paddingTop: '12px', paddingBottom: '12px',
                      borderRadius: '12px', fontSize: '14px', color: '#fff',
                      backgroundColor: '#1A1A1A',
                      border: `1px solid ${errors.email ? '#EF4444' : '#272727'}`,
                      outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
                      transition: 'border-color 0.15s, box-shadow 0.15s',
                    }}
                    onFocus={(e) => { e.target.style.borderColor = '#F9A619'; e.target.style.boxShadow = '0 0 0 3px rgba(249,166,25,0.08)'; }}
                    onBlur={(e) => { e.target.style.borderColor = errors.email ? '#EF4444' : '#272727'; e.target.style.boxShadow = 'none'; }}
                  />
                </div>
                {errors.email && (
                  <span style={{ fontSize: '12px', color: '#EF4444', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <svg width="12" height="12" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {errors.email.message}
                  </span>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading}
                style={{
                  width: '100%', padding: '14px',
                  borderRadius: '12px', fontSize: '14px',
                  fontWeight: 700, color: '#121212',
                  backgroundColor: isLoading ? '#c47d0e' : '#F9A619',
                  border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  transition: 'opacity 0.2s', marginTop: '4px',
                  opacity: isLoading ? 0.7 : 1,
                }}
              >
                {isLoading ? (
                  <>
                    <svg style={{ animation: 'spin 1s linear infinite' }} width="16" height="16" fill="none" viewBox="0 0 24 24">
                      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Sending...
                  </>
                ) : 'Send Reset Link'}
              </button>
            </form>

            {/* Divider + back */}
            <div style={{ marginTop: '28px', paddingTop: '20px', borderTop: '1px solid #1E1E1E', textAlign: 'center' }}>
              <Link
                href="/login"
                style={{
                  fontSize: '13px', color: '#555', textDecoration: 'none',
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  transition: 'color 0.15s',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = '#fff'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = '#555'; }}
              >
                <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                  <path d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Back to login
              </Link>
            </div>
          </>
        ) : (
          /* ── Success state ── */
          <>
            {/* Success icon */}
            <div style={{
              width: '52px', height: '52px', borderRadius: '14px',
              backgroundColor: 'rgba(34,197,94,0.08)',
              border: '1px solid rgba(34,197,94,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: '24px',
            }}>
              <svg width="24" height="24" fill="none" stroke="#22C55E" strokeWidth="1.5" viewBox="0 0 24 24">
                <path d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <h1 style={{ fontSize: '28px', fontWeight: 900, color: '#fff', marginBottom: '6px', letterSpacing: '-0.5px' }}>
              Check your inbox
            </h1>
            <p style={{ fontSize: '14px', color: '#555', lineHeight: 1.6, marginBottom: '16px' }}>
              We sent a password reset link to:
            </p>
            <p style={{
              fontSize: '14px', fontWeight: 600, color: '#F9A619',
              backgroundColor: 'rgba(249,166,25,0.06)',
              border: '1px solid rgba(249,166,25,0.15)',
              borderRadius: '10px', padding: '10px 14px',
              marginBottom: '28px', wordBreak: 'break-all',
            }}>
              {getValues('email')}
            </p>

            <p style={{ fontSize: '13px', color: '#444', lineHeight: 1.7, marginBottom: '28px' }}>
              Didn't receive it? Check your spam folder or{' '}
              <button
                onClick={() => setSent(false)}
                style={{
                  background: 'none', border: 'none', color: '#F9A619',
                  cursor: 'pointer', fontSize: '13px', padding: 0, fontFamily: 'inherit',
                }}
              >
                try again
              </button>
              .
            </p>

            {/* Back to login */}
            <div style={{ paddingTop: '20px', borderTop: '1px solid #1E1E1E' }}>
              <Link
                href="/login"
                style={{
                  fontSize: '13px', color: '#555', textDecoration: 'none',
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  transition: 'color 0.15s',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = '#fff'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = '#555'; }}
              >
                <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                  <path d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Back to login
              </Link>
            </div>
          </>
        )}

        {/* Footer */}
        <div style={{ marginTop: '40px', textAlign: 'center' }}>
          <p style={{ fontSize: '11px', color: '#2A2A2A' }}>
            © {new Date().getFullYear()} Codeploy. All rights reserved.
          </p>
        </div>

      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        input { font-family: inherit; }
        input::placeholder { color: #333; }
      `}</style>
    </div>
  );
}