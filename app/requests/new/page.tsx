'use client';

import Layout from '@/components/shared/Layout';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low', description: 'No rush, whenever possible', color: '#555' },
  { value: 'medium', label: 'Medium', description: 'Normal timeline', color: '#F59E0B' },
  { value: 'high', label: 'High', description: 'Urgent, needs attention soon', color: '#EF4444' },
];

export default function NewRequestPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    serviceName: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!form.title.trim()) newErrors.title = 'Title is required';
    if (form.title.trim().length < 5) newErrors.title = 'Title must be at least 5 characters';
    if (!form.description.trim()) newErrors.description = 'Description is required';
    if (form.description.trim().length < 20) newErrors.description = 'Please provide more detail (at least 20 characters)';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          priority: form.priority,
          serviceName: form.serviceName.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to submit request');
        return;
      }
      toast.success('Request submitted successfully!');
      router.push('/requests');
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const inputStyle = (hasError?: boolean) => ({
    width: '100%',
    padding: '11px 14px',
    borderRadius: '12px',
    fontSize: '14px',
    color: '#fff',
    backgroundColor: '#212121',
    border: hasError ? '1px solid #EF4444' : '1px solid #2A2A2A',
    outline: 'none',
    boxSizing: 'border-box' as const,
    transition: 'border-color 0.15s',
    fontFamily: 'inherit',
  });

  const labelStyle = {
    fontSize: '11px', fontWeight: 700 as const,
    letterSpacing: '1.5px', textTransform: 'uppercase' as const,
    color: '#616161', marginBottom: '7px', display: 'block' as const,
  };

  return (
    <Layout>
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>

        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
          <button
            onClick={() => window.history.back()}
            style={{
              fontSize: '13px', color: '#555', background: 'none',
              border: 'none', cursor: 'pointer', padding: 0, transition: 'color 0.15s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = '#555'; }}
          >
            Requests
          </button>
          <svg width="12" height="12" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24">
            <path d="M8.25 4.5l7.5 7.5-7.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: '13px', color: '#fff' }}>New Request</span>
        </div>

        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <h1 className="page-title" style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '6px' }}>
            Submit a Request
          </h1>
          <p style={{ fontSize: '14px', color: '#555' }}>
            Describe what you need and we&apos;ll get right on it.
          </p>
        </div>

        {/* Form card */}
        <div className="form-card" style={{
          backgroundColor: '#1A1A1A',
          border: '1px solid #1E1E1E',
          borderRadius: '20px',
          padding: '32px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}>

          {/* Title */}
          <div>
            <label style={labelStyle}>Request Title</label>
            <input
              type="text"
              placeholder="e.g. Update homepage hero text"
              value={form.title}
              onChange={(e) => {
                setForm({ ...form, title: e.target.value });
                if (errors.title) setErrors({ ...errors, title: '' });
              }}
              style={inputStyle(!!errors.title)}
              onFocus={(e) => { if (!errors.title) e.target.style.borderColor = '#F9A619'; }}
              onBlur={(e) => { if (!errors.title) e.target.style.borderColor = '#2A2A2A'; }}
            />
            {errors.title && (
              <p style={{ fontSize: '12px', color: '#EF4444', marginTop: '5px' }}>{errors.title}</p>
            )}
          </div>

          {/* Service */}
          <div>
            <label style={labelStyle}>
              Related Service{' '}
              <span style={{ color: '#444', fontWeight: 400, textTransform: 'none', letterSpacing: 0, fontSize: '11px' }}>
                (optional)
              </span>
            </label>
            <input
              type="text"
              placeholder="e.g. Website Maintenance, SEO, Mobile App..."
              value={form.serviceName}
              onChange={(e) => setForm({ ...form, serviceName: e.target.value })}
              style={inputStyle()}
              onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
              onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
            />
          </div>

          {/* Description */}
          <div>
            <label style={labelStyle}>Description</label>
            <textarea
              placeholder="Describe exactly what you need. The more detail you provide, the faster we can help..."
              value={form.description}
              onChange={(e) => {
                setForm({ ...form, description: e.target.value });
                if (errors.description) setErrors({ ...errors, description: '' });
              }}
              rows={6}
              style={{
                ...inputStyle(!!errors.description),
                resize: 'vertical',
                minHeight: '140px',
                lineHeight: 1.6,
              }}
              onFocus={(e) => { if (!errors.description) e.target.style.borderColor = '#F9A619'; }}
              onBlur={(e) => { if (!errors.description) e.target.style.borderColor = '#2A2A2A'; }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '5px' }}>
              {errors.description ? (
                <p style={{ fontSize: '12px', color: '#EF4444' }}>{errors.description}</p>
              ) : <span />}
              <p style={{ fontSize: '11px', color: '#444' }}>
                {form.description.length} chars
              </p>
            </div>
          </div>

          {/* Priority */}
          <div>
            <label style={labelStyle}>Priority</label>
            <div className="priority-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              {PRIORITY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setForm({ ...form, priority: option.value })}
                  style={{
                    padding: '12px',
                    borderRadius: '12px',
                    border: form.priority === option.value
                      ? `1px solid ${option.color}40`
                      : '1px solid #272727',
                    backgroundColor: form.priority === option.value
                      ? `${option.color}10`
                      : 'transparent',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <div style={{
                      width: '8px', height: '8px', borderRadius: '50%',
                      backgroundColor: option.color, flexShrink: 0,
                    }} />
                    <span style={{
                      fontSize: '13px', fontWeight: 700,
                      color: form.priority === option.value ? option.color : '#fff',
                    }}>
                      {option.label}
                    </span>
                  </div>
                  <p className="priority-desc" style={{ fontSize: '11px', color: '#555', lineHeight: 1.4 }}>
                    {option.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div style={{ height: '1px', backgroundColor: '#222' }} />

          {/* Actions */}
          <div className="form-actions" style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button
              onClick={() => window.history.back()}
              disabled={isLoading}
              style={{
                padding: '11px 20px', borderRadius: '12px',
                fontSize: '13px', fontWeight: 600,
                border: '1px solid #272727', backgroundColor: 'transparent',
                color: '#757575', cursor: 'pointer', transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#222';
                e.currentTarget.style.color = '#fff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.color = '#757575';
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={isLoading}
              style={{
                padding: '11px 24px', borderRadius: '12px',
                fontSize: '13px', fontWeight: 700,
                border: 'none', backgroundColor: isLoading ? '#c47d0e' : '#F9A619',
                color: '#212121', cursor: isLoading ? 'not-allowed' : 'pointer',
                transition: 'opacity 0.15s', display: 'flex', alignItems: 'center', gap: '8px',
              }}
            >
              {isLoading ? (
                <>
                  <svg style={{ animation: 'spin 1s linear infinite' }} width="14" height="14" fill="none" viewBox="0 0 24 24">
                    <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#212121" strokeWidth="3" />
                    <path style={{ opacity: 0.75 }} fill="#212121" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Submitting...
                </>
              ) : (
                <>
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Submit Request
                </>
              )}
            </button>
          </div>

        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          .page-title { font-size: 20px !important; }

          /* Form card — tighter padding on phone */
          .form-card { padding: 20px 16px !important; border-radius: 16px !important; gap: 20px !important; }

          /* Priority grid — stack to 1 column so each option has room */
          .priority-grid { grid-template-columns: 1fr !important; gap: 8px !important; }

          /* Hide description text in priority buttons to keep them compact */
          .priority-desc { display: none !important; }

          /* Actions — full width buttons stacked, submit on top */
          .form-actions {
            flex-direction: column-reverse !important;
            gap: 8px !important;
          }
          .form-actions button {
            width: 100% !important;
            justify-content: center !important;
          }
        }
      `}</style>
    </Layout>
  );
}