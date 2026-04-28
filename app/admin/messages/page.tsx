'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useRef, useState, useCallback } from 'react';
import toast from 'react-hot-toast';

interface Thread {
  id: string;
  clientId: string;
  clientName: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadByAdmin?: boolean;
}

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
  isBroadcast?: boolean;
}

function formatTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatFullTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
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

export default function AdminMessagesPage() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeThread, setActiveThread] = useState<Thread | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const [search, setSearch] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);
  const [showBroadcast, setShowBroadcast] = useState(false);
  const [broadcastContent, setBroadcastContent] = useState('');
  const [broadcasting, setBroadcasting] = useState(false);
  // Mobile-only: controls whether chat panel or sidebar is visible
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);
  const activeThreadIdRef = useRef<string | null>(null);
  const isFirstLoad = useRef(true);
  const prevMessageCount = useRef(0);

  useEffect(() => { activeThreadIdRef.current = activeThread?.id ?? null; }, [activeThread]);

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json())
      .then(d => { if (d.user?.id) setCurrentUserId(d.user.id); })
      .catch(() => {});
  }, []);

  const loadThreads = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoadingThreads(true);
      const res = await fetch('/api/messages/threads');
      if (!res.ok) return;
      const data = await res.json();
      setThreads(data.threads || []);
    } catch {
      if (!silent) toast.error('Failed to load conversations');
    } finally {
      if (!silent) setLoadingThreads(false);
    }
  }, []);

  useEffect(() => { loadThreads(); }, [loadThreads]);

  const loadMessages = useCallback(async (threadId: string, silent = false) => {
    try {
      if (!silent) setLoadingMessages(true);
      const res = await fetch(`/api/messages/threads/${threadId}`);
      if (!res.ok) return;
      const data = await res.json();
      const incoming: Message[] = data.messages || [];
      setMessages(prev => {
        if (prev.length === incoming.length && incoming.every((m, i) => m.id === prev[i]?.id)) return prev;
        return incoming;
      });
      setThreads(prev => prev.map(t => t.id === threadId ? { ...t, unreadByAdmin: false } : t));
    } catch {
      if (!silent) toast.error('Failed to load messages');
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    if (!activeThread) return;
    loadMessages(activeThread.id);
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(() => {
      const tid = activeThreadIdRef.current;
      if (tid) { loadMessages(tid, true); loadThreads(true); }
    }, 5000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [activeThread?.id, loadMessages, loadThreads]);

  useEffect(() => {
    isFirstLoad.current = true;
    prevMessageCount.current = 0;
  }, [activeThread?.id]);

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

  const handleSelectThread = (thread: Thread) => {
    if (thread.id === activeThread?.id) return;
    setActiveThread(thread);
    setMessages([]);
    setInput('');
    setPendingAttachments([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    // On mobile, open chat panel after selecting a thread
    setMobileChatOpen(true);
  };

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
    if ((!trimmed && pendingAttachments.length === 0) || sending || !activeThread) return;
    setSending(true);
    const attachmentsToSend = [...pendingAttachments];
    const tempId = `temp-${Date.now()}`;
    const tempMsg: Message = {
      id: tempId, threadId: activeThread.id,
      senderId: currentUserId, senderName: 'You', senderRole: 'admin',
      content: trimmed, attachments: attachmentsToSend,
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempMsg]);
    setInput('');
    setPendingAttachments([]);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    try {
      const res = await fetch(`/api/messages/threads/${activeThread.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: trimmed, attachments: attachmentsToSend }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages(prev => prev.filter(m => m.id !== tempId));
        setInput(trimmed);
        setPendingAttachments(attachmentsToSend);
        toast.error(data.error || 'Failed to send');
        return;
      }
      setMessages(prev => prev.map(m => m.id === tempId ? { ...data.message } : m));
      setThreads(prev => prev.map(t => t.id === activeThread.id ? { ...t, lastMessage: trimmed.slice(0, 80), lastMessageAt: new Date().toISOString() } : t));
    } catch {
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setInput(trimmed);
      setPendingAttachments(attachmentsToSend);
      toast.error('Something went wrong');
    } finally {
      setSending(false);
    }
  };

  const handleBroadcast = async () => {
    if (!broadcastContent.trim()) { toast.error('Please enter a message'); return; }
    setBroadcasting(true);
    try {
      const res = await fetch('/api/messages/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: broadcastContent.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Broadcast sent!');
        setShowBroadcast(false);
        setBroadcastContent('');
        loadThreads(true);
      } else {
        toast.error(data.error || 'Failed to send broadcast');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setBroadcasting(false);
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
  const filteredThreads = threads.filter(t => search === '' || t.clientName.toLowerCase().includes(search.toLowerCase()));
  const grouped = groupMessagesByDate(messages);

  return (
    <Layout>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

        {/* Header */}
        <div className="page-header" style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 className="page-title" style={{ fontSize: '26px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px', marginBottom: '4px' }}>Messages</h1>
            <p className="page-subtitle" style={{ fontSize: '14px', color: '#757575' }}>Client conversations.</p>
          </div>
          <button onClick={() => setShowBroadcast(true)} className="broadcast-btn"
            style={{ padding: '9px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 700, border: '1px solid rgba(249,166,25,0.3)', backgroundColor: 'rgba(249,166,25,0.08)', color: '#F9A619', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '7px', transition: 'all 0.15s', whiteSpace: 'nowrap' }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(249,166,25,0.15)'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'rgba(249,166,25,0.08)'; }}
          >
            <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 01-1.44-4.282m3.102.069a18.03 18.03 0 01-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 018.835 2.535M10.34 6.66a23.847 23.847 0 008.835-2.535m0 0A23.74 23.74 0 0018.795 3m.38 1.125a23.91 23.91 0 011.014 5.395m-1.014 8.855c-.118.38-.245.754-.38 1.125m.38-1.125a23.91 23.91 0 001.014-5.395m0-3.46c.495.413.811 1.035.811 1.73 0 .695-.316 1.317-.811 1.73m0-3.46a24.347 24.347 0 010 3.46" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Broadcast to All
          </button>
        </div>

        {/* Main layout */}
        <div
          className="messages-grid"
          style={{ display: 'grid', gridTemplateColumns: '260px 1fr', height: 'calc(100vh - 200px)', backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E', borderRadius: '20px', overflow: 'hidden' }}
        >
          {/* Thread sidebar */}
          <div
            className={`thread-sidebar${mobileChatOpen ? ' mobile-hidden' : ''}`}
            style={{ borderRight: '1px solid #272727', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
          >
            <div style={{ padding: '12px', borderBottom: '1px solid #272727', flexShrink: 0 }}>
              <div style={{ position: 'relative' }}>
                <svg style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                  width="12" height="12" fill="none" stroke="#555" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <input type="text" placeholder="Search clients..." value={search} onChange={e => setSearch(e.target.value)}
                  style={{ width: '100%', padding: '7px 10px 7px 28px', borderRadius: '8px', fontSize: '12px', color: '#e0e0e0', backgroundColor: '#212121', border: '1px solid #2A2A2A', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }}
                  onFocus={e => { e.target.style.borderColor = '#F9A619'; }}
                  onBlur={e => { e.target.style.borderColor = '#2A2A2A'; }}
                />
              </div>
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {loadingThreads ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 0' }}>
                  <svg style={{ animation: 'spin 1s linear infinite' }} width="18" height="18" fill="none" viewBox="0 0 24 24">
                    <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
                    <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                </div>
              ) : filteredThreads.length === 0 ? (
                <div style={{ padding: '28px 16px', textAlign: 'center' }}>
                  <p style={{ fontSize: '13px', color: '#666' }}>{search ? 'No clients found' : 'No conversations yet'}</p>
                </div>
              ) : filteredThreads.map(thread => {
                const isActive = activeThread?.id === thread.id;
                return (
                  <div key={thread.id} onClick={() => handleSelectThread(thread)}
                    style={{ padding: '12px 14px', cursor: 'pointer', backgroundColor: isActive ? 'rgba(249,166,25,0.06)' : 'transparent', borderLeft: isActive ? '2px solid #F9A619' : '2px solid transparent', borderBottom: '1px solid #1E1E1E', transition: 'all 0.1s' }}
                    onMouseEnter={e => { if (!isActive) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'; }}
                    onMouseLeave={e => { if (!isActive) e.currentTarget.style.backgroundColor = 'transparent'; }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                      <div style={{ position: 'relative', flexShrink: 0 }}>
                        <div style={{ width: '34px', height: '34px', borderRadius: '9px', backgroundColor: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, color: '#3B82F6' }}>
                          {getInitials(thread.clientName)}
                        </div>
                        {thread.unreadByAdmin && (
                          <div style={{ position: 'absolute', top: '-2px', right: '-2px', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#F9A619', border: '2px solid #1A1A1A' }} />
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                          <p style={{ fontSize: '13px', fontWeight: thread.unreadByAdmin ? 700 : 500, color: thread.unreadByAdmin ? '#fff' : '#ccc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {thread.clientName}
                          </p>
                          {thread.lastMessageAt && (
                            <p style={{ fontSize: '10px', color: '#555', flexShrink: 0, marginLeft: '6px' }}>{formatTime(thread.lastMessageAt)}</p>
                          )}
                        </div>
                        {thread.lastMessage && (
                          <p style={{ fontSize: '11px', color: thread.unreadByAdmin ? '#999' : '#555', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {thread.lastMessage}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chat panel */}
          <div
            className={`chat-panel${!mobileChatOpen ? ' mobile-hidden' : ''}`}
            style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
          >
            {!activeThread ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '14px', backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" fill="none" stroke="#F9A619" strokeWidth="1.5" viewBox="0 0 24 24">
                    <path d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>Select a conversation</p>
                <p style={{ fontSize: '13px', color: '#666', textAlign: 'center', maxWidth: '220px', lineHeight: 1.6 }}>Choose a client from the left to view their messages.</p>
              </div>
            ) : (
              <>
                {/* Chat header */}
                <div style={{ padding: '12px 18px', borderBottom: '1px solid #272727', display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                  {/* Back button — mobile only */}
                  <button
                    className="back-btn"
                    onClick={() => setMobileChatOpen(false)}
                    style={{ display: 'none', width: '30px', height: '30px', borderRadius: '8px', border: '1px solid #272727', backgroundColor: 'transparent', color: '#9E9E9E', cursor: 'pointer', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                  >
                    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M15.75 19.5L8.25 12l7.5-7.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, color: '#3B82F6', flexShrink: 0 }}>
                    {getInitials(activeThread.clientName)}
                  </div>
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>{activeThread.clientName}</p>
                    <p style={{ fontSize: '11px', color: '#666' }}>Client</p>
                  </div>
                </div>

                {/* Messages */}
                <div className="messages-area" style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '2px', minHeight: 0 }}>
                  {loadingMessages ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                      <svg style={{ animation: 'spin 1s linear infinite' }} width="20" height="20" fill="none" viewBox="0 0 24 24">
                        <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="#F9A619" strokeWidth="3" />
                        <path style={{ opacity: 0.75 }} fill="#F9A619" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    </div>
                  ) : messages.length === 0 ? (
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <p style={{ fontSize: '13px', color: '#666' }}>No messages yet. Say hello 👋</p>
                    </div>
                  ) : (
                    <>
                      {grouped.map(group => (
                        <div key={group.label}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '14px 0 12px' }}>
                            <div style={{ flex: 1, height: '1px', backgroundColor: '#272727' }} />
                            <span style={{ fontSize: '11px', color: '#666', fontWeight: 600 }}>{group.label}</span>
                            <div style={{ flex: 1, height: '1px', backgroundColor: '#272727' }} />
                          </div>
                          {group.messages.map((msg, i) => {
                            const isMe = msg.senderRole === 'admin';
                            const prevMsg = i > 0 ? group.messages[i - 1] : null;
                            const isSameSender = prevMsg?.senderRole === msg.senderRole;
                            return (
                              <div key={msg.id} style={{ display: 'flex', flexDirection: isMe ? 'row-reverse' : 'row', alignItems: 'flex-start', gap: '8px', marginBottom: isSameSender ? '3px' : '12px' }}>
                                {!isMe && (
                                  <div style={{ width: '26px', height: '26px', borderRadius: '7px', backgroundColor: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: 700, color: '#3B82F6', flexShrink: 0, marginTop: '2px', visibility: isSameSender ? 'hidden' : 'visible' }}>
                                    {getInitials(msg.senderName)}
                                  </div>
                                )}
                                <div className="msg-bubble" style={{ maxWidth: '65%', display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', gap: '3px' }}>
                                  {!isSameSender && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', paddingLeft: isMe ? 0 : '2px', paddingRight: isMe ? '2px' : 0 }}>
                                      <p style={{ fontSize: '11px', color: '#666' }}>{isMe ? 'You' : msg.senderName}</p>
                                      {msg.isBroadcast && (
                                        <span style={{ fontSize: '9px', fontWeight: 700, padding: '1px 5px', borderRadius: '4px', backgroundColor: 'rgba(249,166,25,0.1)', color: '#F9A619', border: '1px solid rgba(249,166,25,0.2)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                          Broadcast
                                        </span>
                                      )}
                                    </div>
                                  )}
                                  {msg.content && (
                                    <div style={{ padding: '9px 13px', borderRadius: isMe ? '14px 14px 4px 14px' : '14px 14px 14px 4px', backgroundColor: isMe ? '#F9A619' : '#252525', border: isMe ? 'none' : '1px solid #303030' }}>
                                      <p style={{ fontSize: '13px', color: isMe ? '#121212' : '#f0f0f0', lineHeight: 1.55, whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: 0 }}>
                                        {msg.content}
                                      </p>
                                    </div>
                                  )}
                                  {msg.attachments?.length > 0 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                                      {msg.attachments.map((att, ai) => (
                                        isImage(att.type) ? (
                                          <div key={ai} onClick={() => setLightbox({ url: att.url, name: att.name })}
                                            style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid #303030', cursor: 'zoom-in', maxWidth: '200px' }}>
                                            <img src={att.url} alt={att.name} style={{ width: '100%', maxHeight: '180px', objectFit: 'cover', display: 'block' }} />
                                          </div>
                                        ) : isPdf(att.type) ? (
                                          <a key={ai} href={att.url} target="_blank" rel="noopener noreferrer"
                                            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '9px 12px', borderRadius: '10px', backgroundColor: isMe ? 'rgba(249,166,25,0.12)' : '#252525', border: `1px solid ${isMe ? 'rgba(249,166,25,0.25)' : '#303030'}`, textDecoration: 'none', maxWidth: '220px' }}>
                                            <div style={{ width: '28px', height: '28px', borderRadius: '7px', backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                              <svg width="13" height="13" fill="none" stroke="#EF4444" strokeWidth="1.5" viewBox="0 0 24 24">
                                                <path d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" strokeLinecap="round" strokeLinejoin="round" />
                                              </svg>
                                            </div>
                                            <div style={{ minWidth: 0 }}>
                                              <p style={{ fontSize: '12px', color: isMe ? '#F9A619' : '#e0e0e0', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0 }}>{att.name}</p>
                                              <p style={{ fontSize: '10px', color: '#757575', margin: '1px 0 0' }}>PDF · {formatFileSize(att.size)}</p>
                                            </div>
                                          </a>
                                        ) : (
                                          <a key={ai} href={att.url} target="_blank" rel="noopener noreferrer"
                                            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '9px 12px', borderRadius: '10px', backgroundColor: isMe ? 'rgba(249,166,25,0.12)' : '#252525', border: `1px solid ${isMe ? 'rgba(249,166,25,0.25)' : '#303030'}`, textDecoration: 'none', maxWidth: '220px' }}>
                                            <svg width="14" height="14" fill="none" stroke={isMe ? '#F9A619' : '#9E9E9E'} strokeWidth="1.5" viewBox="0 0 24 24">
                                              <path d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                            <div style={{ minWidth: 0 }}>
                                              <p style={{ fontSize: '12px', color: isMe ? '#F9A619' : '#e0e0e0', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0 }}>{att.name}</p>
                                              <p style={{ fontSize: '10px', color: '#757575', margin: '1px 0 0' }}>{formatFileSize(att.size)}</p>
                                            </div>
                                          </a>
                                        )
                                      ))}
                                    </div>
                                  )}
                                  <p style={{ fontSize: '10px', color: '#666', paddingLeft: '2px', paddingRight: '2px' }}>
                                    {formatFullTime(msg.createdAt)}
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

                {/* Pending attachments */}
                {pendingAttachments.length > 0 && (
                  <div style={{ padding: '6px 16px 0', display: 'flex', gap: '6px', flexWrap: 'wrap', borderTop: '1px solid #272727' }}>
                    {pendingAttachments.map((att, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '3px 8px', backgroundColor: 'rgba(249,166,25,0.08)', border: '1px solid rgba(249,166,25,0.2)', borderRadius: '6px' }}>
                        <span style={{ fontSize: '11px', color: '#F9A619', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{att.name}</span>
                        <button onClick={() => setPendingAttachments(prev => prev.filter((_, idx) => idx !== i))}
                          style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', padding: 0, display: 'flex' }}>
                          <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Input */}
                <div className="input-area" style={{ padding: '14px 20px', borderTop: '1px solid #272727', flexShrink: 0 }}>
                  <div
                    style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', backgroundColor: '#212121', border: '1px solid #272727', borderRadius: '14px', padding: '10px 10px 10px 14px', transition: 'border-color 0.15s' }}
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
                      placeholder={`Reply to ${activeThread.clientName}...`}
                      rows={1}
                      style={{ flex: 1, background: 'none', border: 'none', outline: 'none', resize: 'none', fontSize: '14px', color: '#e0e0e0', lineHeight: 1.55, fontFamily: 'inherit', padding: 0, maxHeight: '120px', overflowY: 'auto', alignSelf: 'center' }}
                    />

                    <button onClick={handleSend} disabled={!hasContent || sending}
                      style={{ width: '34px', height: '34px', borderRadius: '9px', backgroundColor: hasContent ? '#F9A619' : '#272727', border: 'none', cursor: hasContent && !sending ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'background-color 0.15s' }}
                    >
                      <svg width="14" height="14" fill="none" stroke={hasContent ? '#121212' : '#555'} strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                </div>
                <input ref={fileInputRef} type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" style={{ display: 'none' }} onChange={handleFileSelect} />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Image lightbox */}
      {lightbox && (
        <div onClick={() => setLightbox(null)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px', cursor: 'zoom-out' }}>
          <div onClick={e => e.stopPropagation()} style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh' }}>
            <img src={lightbox.url} alt={lightbox.name} style={{ maxWidth: '100%', maxHeight: '85vh', objectFit: 'contain', borderRadius: '12px', display: 'block' }} />
            <p style={{ fontSize: '12px', color: '#888', textAlign: 'center', marginTop: '8px' }}>{lightbox.name}</p>
            <button onClick={() => setLightbox(null)}
              style={{ position: 'absolute', top: '-12px', right: '-12px', width: '26px', height: '26px', borderRadius: '50%', backgroundColor: '#1A1A1A', border: '1px solid #272727', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Broadcast Modal */}
      {showBroadcast && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div className="broadcast-modal" style={{ backgroundColor: '#1A1A1A', border: '1px solid #272727', borderRadius: '20px', padding: '28px', width: '100%', maxWidth: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '17px', fontWeight: 900, color: '#fff', marginBottom: '3px' }}>Broadcast Message</h2>
                <p style={{ fontSize: '13px', color: '#666' }}>Send a message to all active clients at once.</p>
              </div>
              <button onClick={() => { setShowBroadcast(false); setBroadcastContent(''); }}
                style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer', padding: '2px' }}>
                <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            <div style={{ backgroundColor: 'rgba(249,166,25,0.06)', border: '1px solid rgba(249,166,25,0.15)', borderRadius: '10px', padding: '10px 14px', marginBottom: '16px', display: 'flex', gap: '8px' }}>
              <svg width="13" height="13" fill="none" stroke="#F9A619" strokeWidth="1.5" viewBox="0 0 24 24" style={{ flexShrink: 0, marginTop: '1px' }}>
                <path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p style={{ fontSize: '12px', color: '#9E9E9E', lineHeight: 1.6, margin: 0 }}>
                This message will be sent to <strong style={{ color: '#F9A619' }}>all active clients</strong> and each will receive an email notification.
              </p>
            </div>
            <textarea placeholder="Type your broadcast message here..." value={broadcastContent}
              onChange={e => setBroadcastContent(e.target.value)} rows={4}
              style={{ width: '100%', padding: '11px 13px', borderRadius: '10px', fontSize: '13px', color: '#e0e0e0', backgroundColor: '#212121', border: '1px solid #2A2A2A', outline: 'none', resize: 'vertical', lineHeight: 1.6, fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s', marginBottom: '16px' }}
              onFocus={e => { e.target.style.borderColor = '#F9A619'; }}
              onBlur={e => { e.target.style.borderColor = '#2A2A2A'; }}
            />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => { setShowBroadcast(false); setBroadcastContent(''); }} disabled={broadcasting}
                style={{ flex: 1, padding: '10px', borderRadius: '10px', fontSize: '13px', fontWeight: 600, border: '1px solid #272727', backgroundColor: 'transparent', color: '#757575', cursor: broadcasting ? 'not-allowed' : 'pointer', opacity: broadcasting ? 0.5 : 1 }}>
                Cancel
              </button>
              <button onClick={handleBroadcast} disabled={broadcasting || !broadcastContent.trim()}
                style={{ flex: 2, padding: '10px', borderRadius: '10px', fontSize: '13px', fontWeight: 700, border: 'none', backgroundColor: !broadcastContent.trim() ? '#333' : broadcasting ? '#c47d0e' : '#F9A619', color: !broadcastContent.trim() ? '#555' : '#212121', cursor: broadcasting || !broadcastContent.trim() ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px' }}>
                {broadcasting ? (
                  <>
                    <svg style={{ animation: 'spin 1s linear infinite' }} width="13" height="13" fill="none" viewBox="0 0 24 24">
                      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                      <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Sending...
                  </>
                ) : 'Send Broadcast'}
              </button>
            </div>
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
          .messages-grid {
            grid-template-columns: 1fr !important;
            height: calc(100dvh - 160px) !important;
            border-radius: 16px !important;
          }
          /* On tablet, sidebar always takes full width, chat panel overlays */
          .thread-sidebar { border-right: none !important; }
          .chat-panel { position: absolute; width: 100%; height: 100%; top: 0; left: 0; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          /* Header */
          .page-header { margin-bottom: 12px !important; flex-wrap: nowrap !important; }
          .page-title { font-size: 20px !important; margin-bottom: 2px !important; }
          .page-subtitle { font-size: 12px !important; }
          .broadcast-btn { padding: 7px 10px !important; font-size: 12px !important; gap: 5px !important; border-radius: 9px !important; }

          /* Grid — single column, full dynamic height */
          .messages-grid {
            grid-template-columns: 1fr !important;
            height: calc(100dvh - 150px) !important;
            border-radius: 14px !important;
            position: relative !important;
          }

          /* Sidebar — always present, full width */
          .thread-sidebar {
            border-right: none !important;
            width: 100% !important;
            position: absolute !important;
            inset: 0 !important;
            z-index: 1 !important;
            background-color: #1A1A1A !important;
            border-radius: 14px !important;
          }

          /* Chat panel — overlays sidebar when open */
          .chat-panel {
            position: absolute !important;
            inset: 0 !important;
            z-index: 2 !important;
            background-color: #1A1A1A !important;
            border-radius: 14px !important;
          }

          /* Hide sidebar when chat is open, hide chat when sidebar is showing */
          .mobile-hidden { display: none !important; }

          /* Back button — show on mobile */
          .back-btn { display: flex !important; }

          /* Message bubbles — wider on phone */
          .msg-bubble { max-width: 82% !important; }

          /* Messages area — tighter padding */
          .messages-area { padding: 12px 10px !important; }

          /* Input area — tighter */
          .input-area { padding: 10px 12px !important; }

          /* Broadcast modal — fill more screen on phone */
          .broadcast-modal { padding: 20px 16px !important; border-radius: 16px !important; }
        }
      `}</style>
    </Layout>
  );
}