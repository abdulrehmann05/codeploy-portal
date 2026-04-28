'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function AdminLoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, isAdminLogin: true }),
      });
      const result = await res.json();
      if (!res.ok) {
        toast.error(result.error || 'Login failed');
        return;
      }
      if (result.role !== 'admin') {
        toast.error('Access denied. Admin accounts only.');
        await fetch('/api/auth/logout', { method: 'POST' });
        return;
      }
      toast.success('Welcome back!');
      setTimeout(() => {
        window.location.href = '/admin';
      }, 500);
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        width: '100vw',
        minHeight: '100vh',
        backgroundColor: '#121212',
        fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 32px',
      }}
    >
      <div style={{ width: '100%', maxWidth: '360px' }}>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '40px' }}>
          <img
            src="/logo.png"
            alt="Codeploy"
            style={{ width: '36px', height: '36px', borderRadius: '10px' }}
          />
          <span style={{ color: '#fff', fontWeight: 700, letterSpacing: '-0.3px' }}>Codeploy</span>
        </div>

        {/* Heading */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 900, color: '#fff', marginBottom: '6px', letterSpacing: '-0.5px' }}>
            Admin sign in
          </h1>
          <p style={{ fontSize: '14px', color: '#555' }}>
            Restricted to Codeploy team members only
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Email */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            <label style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', color: '#616161' }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <svg style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                width="15" height="15" fill="none" stroke="#444" strokeWidth="1.5" viewBox="0 0 24 24">
                <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <input
                {...register('email')}
                type="email"
                placeholder="admin@codeploy.com"
                autoComplete="email"
                style={{
                  width: '100%', paddingLeft: '40px', paddingRight: '16px',
                  paddingTop: '12px', paddingBottom: '12px',
                  borderRadius: '12px', fontSize: '14px', color: '#fff',
                  backgroundColor: '#1A1A1A',
                  border: `1px solid ${errors.email ? '#EF4444' : '#272727'}`,
                  outline: 'none', transition: 'border-color 0.15s, box-shadow 0.15s',
                }}
                onFocus={e => { e.target.style.borderColor = '#F9A619'; e.target.style.boxShadow = '0 0 0 3px rgba(249,166,25,0.08)'; }}
                onBlur={e => { e.target.style.borderColor = errors.email ? '#EF4444' : '#272727'; e.target.style.boxShadow = 'none'; }}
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

          {/* Password */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            <label style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', color: '#616161' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <svg style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                width="15" height="15" fill="none" stroke="#444" strokeWidth="1.5" viewBox="0 0 24 24">
                <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <input
                {...register('password')}
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••••"
                autoComplete="current-password"
                style={{
                  width: '100%', paddingLeft: '40px', paddingRight: '48px',
                  paddingTop: '12px', paddingBottom: '12px',
                  borderRadius: '12px', fontSize: '14px', color: '#fff',
                  backgroundColor: '#1A1A1A',
                  border: `1px solid ${errors.password ? '#EF4444' : '#272727'}`,
                  outline: 'none', transition: 'border-color 0.15s, box-shadow 0.15s',
                }}
                onFocus={e => { e.target.style.borderColor = '#F9A619'; e.target.style.boxShadow = '0 0 0 3px rgba(249,166,25,0.08)'; }}
                onBlur={e => { e.target.style.borderColor = errors.password ? '#EF4444' : '#272727'; e.target.style.boxShadow = 'none'; }}
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: '13px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#555', padding: 0, display: 'flex' }}>
                {showPassword ? (
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                    <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                    <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            </div>
            {errors.password && (
              <span style={{ fontSize: '12px', color: '#EF4444', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <svg width="12" height="12" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.password.message}
              </span>
            )}
          </div>

          {/* Submit */}
          <button type="submit" disabled={isLoading}
            style={{
              width: '100%', padding: '14px', borderRadius: '12px',
              fontWeight: 700, fontSize: '14px', backgroundColor: '#F9A619',
              color: '#121212', border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer',
              opacity: isLoading ? 0.7 : 1, display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: '8px', transition: 'opacity 0.2s',
              marginTop: '4px',
            }}>
            {isLoading ? (
              <>
                <svg style={{ animation: 'spin 1s linear infinite' }} width="16" height="16" fill="none" viewBox="0 0 24 24">
                  <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Signing in...
              </>
            ) : 'Sign in to Admin Panel'}
          </button>

        </form>

        <p style={{ textAlign: 'center', fontSize: '12px', color: '#333', marginTop: '24px', lineHeight: 1.6 }}>
          Not an admin?{' '}
          <a href="/login" style={{ color: '#555', textDecoration: 'none' }}>Go to client login</a>
        </p>

        <div style={{ marginTop: '28px', paddingTop: '20px', borderTop: '1px solid #1E1E1E', textAlign: 'center' }}>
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