'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useRef, useState, useCallback } from 'react';
import toast from 'react-hot-toast';

interface Attachment {
  name: string;
  url: string;
  type: string;
  size: number;
}

interface Message {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: 'client' | 'admin';
  content: string;
  attachments: Attachment[];
  createdAt: string;
}

function formatTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function groupMessagesByDate(messages: Message[]) {
  const groups: { label: string; messages: Message[] }[] = [];
  let currentLabel = '';
  for (const msg of messages) {
    const date = new Date(msg.createdAt);
    const now = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const isToday = date.toDateString() === now.toDateString();
    const isYesterday = date.toDateString() === yesterday.toDateString();
    const label = isToday ? 'Today' : isYesterday ? 'Yesterday'
      : date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    if (label !== currentLabel) {
      currentLabel = label;
      groups.push({ label, messages: [msg] });
    } else {
      groups[groups.length - 1].messages.push(msg);
    }
  }
  return groups;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isImage(type: string) { return type.startsWith('image/'); }
function isPdf(type: string) { return type === 'application/pdf'; }

export default function MessagesPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);
  const threadIdRef = useRef<string | null>(null);
  const isFirstLoad = useRef(true);
  const prevMessageCount = useRef(0);

  useEffect(() => { threadIdRef.current = threadId; }, [threadId]);

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json())
      .then(d => { if (d.user?.id) setCurrentUserId(d.user.id); })
      .catch(() => {});
  }, []);

  const fetchMessages = useCallback(async (tid: string, silent = false) => {
    try {
      const res = await fetch(`/api/messages/threads/${tid}`);
      if (!res.ok) return;
      const data = await res.json();
      const incoming: Message[] = data.messages || [];
      setMessages(prev => {
        if (prev.length === incoming.length && incoming.every((m, i) => m.id === prev[i]?.id)) return prev;
        return incoming;
      });
    } catch {
      if (!silent) toast.error('Failed to load messages');
    }
  }, []);

  const initialLoad = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/messages/threads');
      if (!res.ok) return;
      const data = await res.json();
      const threads = data.threads || [];
      if (threads.length === 0) return;
      const thread = threads[0];
      setThreadId(thread.id);
      threadIdRef.current = thread.id;
      await fetchMessages(thread.id);
    } catch {
      toast.error('Failed to load conversation');
    } finally {
      setLoading(false);
    }
  }, [fetchMessages]);

  useEffect(() => { initialLoad(); }, [initialLoad]);

  useEffect(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(() => {
      if (threadIdRef.current) fetchMessages(threadIdRef.current, true);
    }, 5000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [fetchMessages]);

  useEffect(() => {
    if (messages.length === 0) return;
    if (isFirstLoad.current) {
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
        isFirstLoad.current = false;
        prevMessageCount.current = messages.length;
      }, 50);
    } else if (messages.length > prevMessageCount.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      prevMessageCount.current = messages.length;
    } else {
      prevMessageCount.current = messages.length;
    }
  }, [messages]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const uploaded: Attachment[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/messages/upload', { method: 'POST', body: formData });
        const data = await res.json();
        if (res.ok) uploaded.push(data.attachment);
        else toast.error(data.error || `Failed to upload ${file.name}`);
      }
      if (uploaded.length > 0) setPendingAttachments(prev => [...prev, ...uploaded]);
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if ((!trimmed && pendingAttachments.length === 0) || sending) return;
    setSending(true);
    const targetThread = threadIdRef.current ?? 'new';
    const attachmentsToSend = [...pendingAttachments];
    const tempId = `temp-${Date.now()}`;
    const tempMsg: Message = {
      id: tempId, threadId: targetThread,
      senderId: currentUserId, senderName: 'You', senderRole: 'client',
      content: trimmed, attachments: attachmentsToSend,
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempMsg]);
    setInput('');
    setPendingAttachments([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    try {
      const res = await fetch(`/api/messages/threads/${targetThread}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: trimmed, attachments: attachmentsToSend }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages(prev => prev.filter(m => m.id !== tempId));
        setInput(trimmed);
        setPendingAttachments(attachmentsToSend);
        toast.error(data.error || 'Failed to send message');
        return;
      }
      if (data.threadId && !threadIdRef.current) {
        setThreadId(data.threadId);
        threadIdRef.current = data.threadId;
      }
      setMessages(prev => prev.map(m => m.id === tempId ? { ...data.message } : m));
    } catch {
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setInput(trimmed);
      setPendingAttachments(attachmentsToSend);
      toast.error('Something went wrong');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
  };

  const hasContent = input.trim().length > 0 || pendingAttachments.length > 0;
  const grouped = groupMessagesByDate(messages);

  return (
    <Layout>
      <div className="messages-container" style={{ maxWidth: '760px', margin: '0 auto', height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column' }}>

        {/* Header */}
        <div className="messages-header" style={{ marginBottom: '20px', flexShrink: 0 }}>
          <h1 className="messages-title" style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '4px' }}>Messages</h1>
          <p style={{ fontSize: '14px', color: '#757575' }}>Direct line to the Codeploy team.</p>
        </div>

        {/* Chat window */}
        <div className="chat-window" style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '20px', overflow: 'hidden', minHeight: 0 }}>

          {/* Chat header */}
          <div style={{ padding: '14px 20px', borderBottom: '1px solid #272727', display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
            <div style={{ width: '34px', height: '34px', borderRadius: '9px', backgroundColor: 'rgba(249,166,25,0.1)', border: '1px solid rgba(249,166,25,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <img src="/logo.png" alt="Codeploy" style={{ width: '20px', height: '20px', borderRadius: '4px' }} />
            </div>
            <div>
              <p style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>Codeploy Team</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#22C55E' }} />
                <p style={{ fontSize: '11px', color: '#757575' }}>Online</p>
              </div>
            </div>
          </div>

          {/* Messages area */}
          <div className="messages-area" style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '2px', minHeight: 0 }}>
            {loading ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                <svg style={{ animation: 'spin 1s linear infinite' }} width="24" height="24" fill="none" viewBox="0 0 24 24">
                  <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
                  <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </div>
            ) : messages.length === 0 ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '40px 0' }}>
                <div style={{ width: '52px', height: '52px', borderRadius: '14px', backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" fill="none" stroke="#F9A619" strokeWidth="1.5" viewBox="0 0 24 24">
                    <path d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>Start the conversation</p>
                <p style={{ fontSize: '13px', color: '#757575', textAlign: 'center', maxWidth: '280px', lineHeight: 1.6 }}>Send a message to the Codeploy team. We typically respond within a few hours.</p>
              </div>
            ) : (
              <>
                {grouped.map(group => (
                  <div key={group.label}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '16px 0 14px' }}>
                      <div style={{ flex: 1, height: '1px', backgroundColor: '#272727' }} />
                      <span style={{ fontSize: '11px', color: '#666', fontWeight: 600, whiteSpace: 'nowrap' }}>{group.label}</span>
                      <div style={{ flex: 1, height: '1px', backgroundColor: '#272727' }} />
                    </div>

                    {group.messages.map((msg, i) => {
                      const isMe = msg.senderRole === 'client';
                      const prevMsg = i > 0 ? group.messages[i - 1] : null;
                      const isSameSender = prevMsg?.senderRole === msg.senderRole;

                      return (
                        <div key={msg.id} className="msg-row" style={{ display: 'flex', flexDirection: isMe ? 'row-reverse' : 'row', alignItems: 'flex-start', gap: '8px', marginBottom: isSameSender ? '3px' : '12px' }}>
                          {!isMe && (
                            <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: 'rgba(249,166,25,0.1)', border: '1px solid rgba(249,166,25,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: isSameSender ? 0 : '2px', visibility: isSameSender ? 'hidden' : 'visible' }}>
                              <img src="/logo.png" alt="Codeploy" style={{ width: '17px', height: '17px', borderRadius: '3px' }} />
                            </div>
                          )}

                          <div className="msg-bubble-wrap" style={{ maxWidth: '68%', display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', gap: '3px' }}>
                            {!isSameSender && (
                              <p style={{ fontSize: '11px', color: '#666', paddingLeft: isMe ? 0 : '2px', paddingRight: isMe ? '2px' : 0 }}>
                                {isMe ? 'You' : msg.senderName}
                              </p>
                            )}
                            {msg.content && (
                              <div style={{ padding: '9px 13px', borderRadius: isMe ? '14px 14px 4px 14px' : '14px 14px 14px 4px', backgroundColor: isMe ? '#F9A619' : '#252525', border: isMe ? 'none' : '1px solid #303030' }}>
                                <p style={{ fontSize: '14px', color: isMe ? '#121212' : '#f0f0f0', lineHeight: 1.55, whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: 0 }}>
                                  {msg.content}
                                </p>
                              </div>
                            )}
                            {msg.attachments?.length > 0 && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                                {msg.attachments.map((att, ai) => (
                                  isImage(att.type) ? (
                                    <div key={ai} onClick={() => setLightbox({ url: att.url, name: att.name })}
                                      style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid #303030', cursor: 'zoom-in', maxWidth: '240px' }}>
                                      <img src={att.url} alt={att.name} style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', display: 'block' }} />
                                    </div>
                                  ) : isPdf(att.type) ? (
                                    <a key={ai} href={att.url} target="_blank" rel="noopener noreferrer"
                                      style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderRadius: '12px', backgroundColor: isMe ? 'rgba(249,166,25,0.12)' : '#252525', border: `1px solid ${isMe ? 'rgba(249,166,25,0.25)' : '#303030'}`, textDecoration: 'none', maxWidth: '240px' }}>
                                      <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <svg width="14" height="14" fill="none" stroke="#EF4444" strokeWidth="1.5" viewBox="0 0 24 24">
                                          <path d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                      </div>
                                      <div style={{ minWidth: 0 }}>
                                        <p style={{ fontSize: '12px', color: isMe ? '#F9A619' : '#e0e0e0', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0 }}>{att.name}</p>
                                        <p style={{ fontSize: '11px', color: '#757575', margin: '1px 0 0' }}>PDF · {formatFileSize(att.size)} · Click to open</p>
                                      </div>
                                    </a>
                                  ) : (
                                    <a key={ai} href={att.url} target="_blank" rel="noopener noreferrer"
                                      style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderRadius: '12px', backgroundColor: isMe ? 'rgba(249,166,25,0.12)' : '#252525', border: `1px solid ${isMe ? 'rgba(249,166,25,0.25)' : '#303030'}`, textDecoration: 'none', maxWidth: '240px' }}>
                                      <svg width="16" height="16" fill="none" stroke={isMe ? '#F9A619' : '#9E9E9E'} strokeWidth="1.5" viewBox="0 0 24 24">
                                        <path d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" strokeLinecap="round" strokeLinejoin="round" />
                                      </svg>
                                      <div style={{ minWidth: 0 }}>
                                        <p style={{ fontSize: '12px', color: isMe ? '#F9A619' : '#e0e0e0', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0 }}>{att.name}</p>
                                        <p style={{ fontSize: '11px', color: '#757575', margin: '1px 0 0' }}>{formatFileSize(att.size)}</p>
                                      </div>
                                    </a>
                                  )
                                ))}
                              </div>
                            )}
                            <p style={{ fontSize: '10px', color: '#666', paddingLeft: '2px', paddingRight: '2px' }}>
                              {formatTime(msg.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
                <div ref={bottomRef} />
              </>
            )}
          </div>

          {/* Pending attachments preview */}
          {pendingAttachments.length > 0 && (
            <div style={{ padding: '8px 16px 0', display: 'flex', gap: '6px', flexWrap: 'wrap', borderTop: '1px solid #272727' }}>
              {pendingAttachments.map((att, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '4px 10px', backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.2)', borderRadius: '6px' }}>
                  <svg width="11" height="11" fill="none" stroke="#F9A619" strokeWidth="1.5" viewBox="0 0 24 24">
                    <path d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span style={{ fontSize: '11px', color: '#F9A619', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{att.name}</span>
                  <button onClick={() => setPendingAttachments(prev => prev.filter((_, idx) => idx !== i))}
                    style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', padding: 0, display: 'flex', marginLeft: '2px' }}>
                    <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="input-area" style={{ padding: '16px 20px', borderTop: '1px solid #272727', flexShrink: 0 }}>
            <div
              style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', backgroundColor: '#212121', border: '1px solid #272727', borderRadius: '16px', padding: '10px 10px 10px 16px', transition: 'border-color 0.15s' }}
              onFocusCapture={e => { e.currentTarget.style.borderColor = '#F9A619'; }}
              onBlurCapture={e => { e.currentTarget.style.borderColor = '#272727'; }}
            >
              <button onClick={() => fileInputRef.current?.click()} disabled={uploading}
                style={{ width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #2A2A2A', backgroundColor: 'transparent', color: uploading ? '#F9A619' : '#555', cursor: uploading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.15s' }}
                onMouseEnter={e => { if (!uploading) { e.currentTarget.style.borderColor = '#F9A619'; e.currentTarget.style.color = '#F9A619'; } }}
                onMouseLeave={e => { if (!uploading) { e.currentTarget.style.borderColor = '#2A2A2A'; e.currentTarget.style.color = '#555'; } }}
              >
                {uploading ? (
                  <svg style={{ animation: 'spin 1s linear infinite' }} width="13" height="13" fill="none" viewBox="0 0 24 24">
                    <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                    <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                    <path d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>

              <textarea ref={textareaRef} value={input} onChange={handleTextareaChange} onKeyDown={handleKeyDown}
                placeholder="Type a message..."
                rows={1}
                style={{ flex: 1, background: 'none', border: 'none', outline: 'none', resize: 'none', fontSize: '14px', color: '#e0e0e0', lineHeight: 1.55, fontFamily: 'inherit', padding: 0, maxHeight: '120px', overflowY: 'auto', alignSelf: 'center' }}
              />

              <button onClick={handleSend} disabled={!hasContent || sending}
                style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: hasContent ? '#F9A619' : '#272727', border: 'none', cursor: hasContent && !sending ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'background-color 0.15s' }}
              >
                <svg width="15" height="15" fill="none" stroke={hasContent ? '#121212' : '#555'} strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            <p className="input-footer-note" style={{ fontSize: '11px', color: '#333', marginTop: '8px', textAlign: 'center' }}>
              Messages are monitored by the Codeploy team during business hours.
            </p>
          </div>

          <input ref={fileInputRef} type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" style={{ display: 'none' }} onChange={handleFileSelect} />
        </div>
      </div>

      {/* Image lightbox */}
      {lightbox && (
        <div onClick={() => setLightbox(null)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px', cursor: 'zoom-out' }}>
          <div onClick={e => e.stopPropagation()} style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh' }}>
            <img src={lightbox.url} alt={lightbox.name}
              style={{ maxWidth: '100%', maxHeight: '85vh', objectFit: 'contain', borderRadius: '12px', display: 'block' }} />
            <p style={{ fontSize: '12px', color: '#888', textAlign: 'center', marginTop: '8px' }}>{lightbox.name}</p>
            <button onClick={() => setLightbox(null)}
              style={{ position: 'absolute', top: '-12px', right: '-12px', width: '28px', height: '28px', borderRadius: '50%', backgroundColor: '#1A1A1A', border: '1px solid #272727', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        textarea::placeholder { color: #555; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2A2A2A; border-radius: 4px; }

        /* ── Tablet (≤768px) ── */
        @media (max-width: 768px) {
          .messages-container { height: calc(100vh - 100px) !important; }
          .messages-header { margin-bottom: 14px !important; }
          .chat-window { border-radius: 16px !important; }
          .messages-area { padding: 16px !important; }
          .input-area { padding: 12px 16px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          /* Container — tighter height to account for mobile browser chrome */
          .messages-container { height: calc(100dvh - 90px) !important; }

          /* Header */
          .messages-header { margin-bottom: 10px !important; }
          .messages-title { font-size: 20px !important; }

          /* Chat window */
          .chat-window { border-radius: 14px !important; }

          /* Messages area — tighter padding, bubbles use more width */
          .messages-area { padding: 12px 10px !important; }
          .msg-bubble-wrap { max-width: 82% !important; }

          /* Input area */
          .input-area { padding: 10px 12px !important; }

          /* Hide footer note — saves ~20px and isn't critical on phone */
          .input-footer-note { display: none !important; }
        }
      `}</style>
    </Layout>
  );
}