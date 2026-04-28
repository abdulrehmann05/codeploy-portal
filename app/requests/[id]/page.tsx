'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import toast from 'react-hot-toast';

interface Comment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: 'client' | 'admin';
  content: string;
  createdAt: string;
}

interface Request {
  id: string;
  title: string;
  description: string;
  status: 'submitted' | 'in-review' | 'in-progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high';
  serviceName?: string;
  clientName: string;
  comments: Comment[];
  createdAt: string;
  updatedAt: string;
}

const STATUS_PIPELINE = [
  { key: 'submitted', label: 'Submitted', icon: '📋' },
  { key: 'in-review', label: 'In Review', icon: '🔍' },
  { key: 'in-progress', label: 'In Progress', icon: '⚙️' },
  { key: 'completed', label: 'Completed', icon: '✅' },
];

const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string }> = {
  submitted: { color: '#3B82F6', bg: 'rgba(59,130,246,0.1)', border: 'rgba(59,130,246,0.2)' },
  'in-review': { color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)' },
  'in-progress': { color: '#F9A619', bg: 'rgba(249,166,25,0.1)', border: 'rgba(249,166,25,0.2)' },
  completed: { color: '#22C55E', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.2)' },
  cancelled: { color: '#EF4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)' },
};

const PRIORITY_CONFIG: Record<string, { color: string }> = {
  low: { color: '#555' },
  medium: { color: '#F59E0B' },
  high: { color: '#EF4444' },
};

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function formatDateShort(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric',
  });
}

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function RequestDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [request, setRequest] = useState<Request | null>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ name: string; role: string } | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [reqRes, userRes] = await Promise.all([
          fetch(`/api/requests/${id}`),
          fetch('/api/auth/me'),
        ]);
        if (reqRes.ok) {
          const data = await reqRes.json();
          setRequest(data.request);
        } else {
          router.push('/requests');
        }
        if (userRes.ok) {
          const userData = await userRes.json();
          setCurrentUser(userData.user);
        }
      } catch {
        router.push('/requests');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, router]);

  const handleAddComment = async () => {
    if (!comment.trim()) return;
    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/requests/${id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: comment.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setRequest((prev) => prev ? {
          ...prev,
          comments: [...(prev.comments || []), data.comment],
        } : prev);
        setComment('');
        toast.success('Comment added!');
      } else {
        toast.error('Failed to add comment');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setSubmittingComment(false);
    }
  };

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

  if (!request) return null;

  const statusConfig = STATUS_CONFIG[request.status];
  const currentStepIndex = STATUS_PIPELINE.findIndex((s) => s.key === request.status);

  return (
    <Layout>
      <div style={{ maxWidth: '860px', margin: '0 auto' }}>

        {/* Breadcrumb */}
        <div className="breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
          <button
            onClick={() => window.history.back()}
            style={{ fontSize: '13px', color: '#555', background: 'none', border: 'none', cursor: 'pointer', padding: 0, transition: 'color 0.15s', flexShrink: 0 }}
            onMouseEnter={(e) => { e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = '#555'; }}
          >
            Requests
          </button>
          <svg width="12" height="12" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path d="M8.25 4.5l7.5 7.5-7.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="breadcrumb-title" style={{ fontSize: '13px', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {request.title}
          </span>
        </div>

        {/* Header */}
        <div className="request-detail-header" style={{ marginBottom: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 className="request-detail-title" style={{ fontSize: '24px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '8px' }}>
                {request.title}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{
                  fontSize: '11px', fontWeight: 600, padding: '3px 10px', borderRadius: '20px',
                  backgroundColor: statusConfig.bg, color: statusConfig.color, border: `1px solid ${statusConfig.border}`,
                  whiteSpace: 'nowrap',
                }}>
                  {request.status.replace('-', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: PRIORITY_CONFIG[request.priority].color }} />
                  <span style={{ fontSize: '12px', color: PRIORITY_CONFIG[request.priority].color, fontWeight: 500, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
                    {request.priority} Priority
                  </span>
                </div>
                {request.serviceName && (
                  <span style={{ fontSize: '11px', color: '#555', backgroundColor: '#222', border: '1px solid #2A2A2A', padding: '2px 8px', borderRadius: '6px', whiteSpace: 'nowrap' }}>
                    {request.serviceName}
                  </span>
                )}
              </div>
            </div>
            <div className="request-submitted-date" style={{ textAlign: 'right', flexShrink: 0 }}>
              <p style={{ fontSize: '11px', color: '#444', marginBottom: '2px' }}>Submitted</p>
              <p style={{ fontSize: '12px', color: '#757575' }}>{formatDate(request.createdAt)}</p>
            </div>
          </div>
        </div>

        {/* Status Pipeline */}
        <div className="pipeline-card" style={{ backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px', padding: '24px', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 700, color: '#fff', marginBottom: '20px', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Status Pipeline
          </h2>
          <div className="pipeline-steps" style={{ display: 'flex', alignItems: 'center', gap: '0' }}>
            {STATUS_PIPELINE.map((step, index) => {
              const isCompleted = index < currentStepIndex;
              const isCurrent = index === currentStepIndex;

              return (
                <div key={step.key} style={{ display: 'flex', alignItems: 'center', flex: index < STATUS_PIPELINE.length - 1 ? 1 : 'none' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    <div className="pipeline-circle" style={{
                      width: '36px', height: '36px', borderRadius: '50%',
                      backgroundColor: isCompleted ? 'rgba(34,197,94,0.1)' : isCurrent ? statusConfig.bg : '#1E1E1E',
                      border: isCompleted ? '2px solid #22C55E' : isCurrent ? `2px solid ${statusConfig.color}` : '2px solid #2A2A2A',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '14px',
                      transition: 'all 0.3s',
                    }}>
                      {isCompleted ? (
                        <svg width="14" height="14" fill="none" stroke="#22C55E" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path d="M4.5 12.75l6 6 9-13.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        <span style={{ fontSize: '13px' }}>{step.icon}</span>
                      )}
                    </div>
                    <span className="pipeline-label" style={{
                      fontSize: '11px', fontWeight: isCurrent ? 700 : 400,
                      color: isCompleted ? '#22C55E' : isCurrent ? statusConfig.color : '#444',
                      whiteSpace: 'nowrap',
                    }}>
                      {step.label}
                    </span>
                  </div>
                  {index < STATUS_PIPELINE.length - 1 && (
                    <div style={{
                      flex: 1, height: '2px', margin: '0 8px', marginBottom: '20px',
                      backgroundColor: isCompleted ? '#22C55E' : '#2A2A2A',
                      transition: 'background-color 0.3s',
                    }} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Description */}
        <div className="detail-card" style={{ backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px', padding: '24px', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 700, color: '#fff', marginBottom: '14px', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Description
          </h2>
          <p style={{ fontSize: '14px', color: '#9E9E9E', lineHeight: 1.7 }}>
            {request.description}
          </p>
        </div>

        {/* Comments */}
        <div className="detail-card" style={{ backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '16px', padding: '24px' }}>
          <h2 style={{ fontSize: '13px', fontWeight: 700, color: '#fff', marginBottom: '20px', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Comments {request.comments?.length > 0 && (
              <span style={{ color: '#444', fontWeight: 400 }}>({request.comments.length})</span>
            )}
          </h2>

          {/* Comment list */}
          {(!request.comments || request.comments.length === 0) ? (
            <div style={{ textAlign: 'center', padding: '24px 0', marginBottom: '24px' }}>
              <p style={{ fontSize: '13px', color: '#444' }}>No comments yet. Be the first to add one.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              {request.comments.map((c) => (
                <div key={c.id} className="comment-row" style={{ display: 'flex', gap: '12px' }}>
                  <div style={{
                    width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0,
                    backgroundColor: c.authorRole === 'admin' ? 'rgba(249,166,25,0.1)' : 'rgba(59,130,246,0.1)',
                    border: c.authorRole === 'admin' ? '1px solid rgba(249,166,25,0.2)' : '1px solid rgba(59,130,246,0.2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '11px', fontWeight: 700,
                    color: c.authorRole === 'admin' ? '#F9A619' : '#3B82F6',
                  }}>
                    {getInitials(c.authorName)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="comment-meta" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: '#fff' }}>{c.authorName}</span>
                      <span style={{
                        fontSize: '10px', fontWeight: 600, padding: '2px 6px', borderRadius: '4px',
                        backgroundColor: c.authorRole === 'admin' ? 'rgba(249,166,25,0.1)' : 'rgba(59,130,246,0.1)',
                        color: c.authorRole === 'admin' ? '#F9A619' : '#3B82F6',
                        textTransform: 'uppercase', letterSpacing: '0.5px',
                        whiteSpace: 'nowrap',
                      }}>
                        {c.authorRole}
                      </span>
                      <span className="comment-date" style={{ fontSize: '11px', color: '#444' }}>{formatDate(c.createdAt)}</span>
                    </div>
                    <div style={{
                      backgroundColor: '#212121', border: '1px solid #272727',
                      borderRadius: '10px', padding: '12px 14px',
                    }}>
                      <p style={{ fontSize: '13px', color: '#9E9E9E', lineHeight: 1.6 }}>{c.content}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Divider */}
          <div style={{ height: '1px', backgroundColor: '#222', marginBottom: '20px' }} />

          {/* Add comment */}
          <div>
            <p style={{ fontSize: '12px', fontWeight: 600, color: '#555', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Add a Comment
            </p>
            <textarea
              placeholder="Type your message here..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              style={{
                width: '100%', padding: '12px 14px',
                borderRadius: '12px', fontSize: '14px', color: '#fff',
                backgroundColor: '#212121', border: '1px solid #2A2A2A',
                outline: 'none', resize: 'vertical', lineHeight: 1.6,
                fontFamily: 'inherit', boxSizing: 'border-box',
                transition: 'border-color 0.15s',
              }}
              onFocus={(e) => { e.target.style.borderColor = '#F9A619'; }}
              onBlur={(e) => { e.target.style.borderColor = '#2A2A2A'; }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
              <button
                onClick={handleAddComment}
                disabled={submittingComment || !comment.trim()}
                style={{
                  padding: '10px 20px', borderRadius: '12px',
                  fontSize: '13px', fontWeight: 700,
                  border: 'none',
                  backgroundColor: !comment.trim() ? '#1E1E1E' : '#F9A619',
                  color: !comment.trim() ? '#444' : '#212121',
                  cursor: !comment.trim() ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s',
                  display: 'flex', alignItems: 'center', gap: '8px',
                }}
              >
                {submittingComment ? (
                  <>
                    <svg style={{ animation: 'spin 1s linear infinite' }} width="12" height="12" fill="none" viewBox="0 0 24 24">
                      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                      <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Sending...
                  </>
                ) : (
                  <>
                    <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Send
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        /* ── Tablet (≤768px) ── */
        @media (max-width: 768px) {
          .request-detail-header { margin-bottom: 20px !important; }
          .request-detail-title { font-size: 20px !important; }
          .pipeline-card { padding: 20px !important; }
          .detail-card { padding: 20px !important; }
          .request-submitted-date p:last-child { font-size: 11px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          /* Breadcrumb — truncate long title */
          .breadcrumb { margin-bottom: 16px !important; }
          .breadcrumb-title { max-width: 180px !important; }

          /* Header — stack date below on phone */
          .request-detail-header { margin-bottom: 16px !important; }
          .request-detail-title { font-size: 18px !important; margin-bottom: 6px !important; }
          .request-submitted-date {
            text-align: left !important;
            width: 100% !important;
            flex-basis: 100% !important;
            margin-top: 4px !important;
          }

          /* Pipeline — shrink circles and labels */
          .pipeline-card { padding: 16px !important; }
          .pipeline-circle {
            width: 28px !important;
            height: 28px !important;
            font-size: '11px' !important;
          }
          .pipeline-label { font-size: 9px !important; }
          .pipeline-steps { gap: 0 !important; }

          /* Description + Comments cards */
          .detail-card { padding: 16px !important; border-radius: 14px !important; }

          /* Comments — hide date, keep name + role badge */
          .comment-date { display: none !important; }
          .comment-row { gap: 10px !important; }
          .comment-meta { gap: 6px !important; }
        }
      `}</style>
    </Layout>
  );
}