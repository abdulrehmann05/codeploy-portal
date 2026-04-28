'use client';

import Layout from '@/components/shared/Layout';
import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import toast from 'react-hot-toast';

interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  title: string;
  amount: number;
  status: 'paid' | 'unpaid' | 'overdue';
  dueDate: string;
  createdAt: string;
  lineItems: LineItem[];
  clientName: string;
  notes?: string;
  paymentLink?: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  paid: { label: 'Paid', color: '#22C55E', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.2)' },
  unpaid: { label: 'Unpaid', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)' },
  overdue: { label: 'Overdue', color: '#EF4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)' },
};

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  });
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export default function InvoiceDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [invoiceRes, sessionRes] = await Promise.all([
          fetch(`/api/billing/${id}`),
          fetch('/api/auth/me'),
        ]);
        if (invoiceRes.ok) {
          const data = await invoiceRes.json();
          setInvoice(data.invoice);
        } else {
          router.push('/billing');
        }
        if (sessionRes.ok) {
          const data = await sessionRes.json();
          setUserRole(data.user?.role || null);
        }
      } catch {
        router.push('/billing');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (PNG, JPG)');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (PNG, JPG)');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleSubmitPayment = async () => {
    if (!selectedFile) {
      toast.error('Please upload a payment screenshot first');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('invoiceId', id);
      const uploadRes = await fetch(`/api/billing/${id}/payment`, {
        method: 'POST',
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        toast.error(uploadData.error || 'Failed to submit payment');
        return;
      }
      toast.success('Payment submitted! We\'ll verify within 24 hours.');
      setShowPayment(false);
      setSelectedFile(null);
      setPreviewUrl(null);
      const res = await fetch(`/api/billing/${id}`);
      if (res.ok) {
        const data = await res.json();
        setInvoice(data.invoice);
      }
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClosePayment = () => {
    setShowPayment(false);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDownloadPdf = async () => {
    if (!invoice) return;
    setDownloadingPdf(true);
    try {
      const res = await fetch(`/api/billing/${id}/pdf`);
      if (!res.ok) {
        toast.error('Failed to generate PDF');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${invoice.invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download PDF');
    } finally {
      setDownloadingPdf(false);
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

  if (!invoice) return null;

  const statusCfg = STATUS_CONFIG[invoice.status];
  const isClient = userRole === 'client';

  return (
    <Layout>
      <div style={{ maxWidth: '760px', margin: '0 auto' }}>

        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
          <button
            onClick={() => window.history.back()}
            style={{ fontSize: '13px', color: '#555', background: 'none', border: 'none', cursor: 'pointer', padding: 0, transition: 'color 0.15s' }}
            onMouseEnter={(e) => { e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = '#555'; }}
          >
            {isClient ? 'Billing' : 'Invoices'}
          </button>
          <svg width="12" height="12" fill="none" stroke="#333" strokeWidth="1.5" viewBox="0 0 24 24">
            <path d="M8.25 4.5l7.5 7.5-7.5 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: '13px', color: '#fff' }}>Invoice #{invoice.invoiceNumber}</span>
        </div>

        {/* Action buttons */}
        <div className="action-bar" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginBottom: '24px' }}>
          <button
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="btn-download"
            style={{
              padding: '9px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 600,
              border: '1px solid #272727', backgroundColor: 'transparent',
              color: downloadingPdf ? '#444' : '#757575',
              cursor: downloadingPdf ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', gap: '6px', transition: 'all 0.15s',
              opacity: downloadingPdf ? 0.7 : 1,
            }}
            onMouseEnter={(e) => { if (!downloadingPdf) { e.currentTarget.style.backgroundColor = '#222'; e.currentTarget.style.color = '#fff'; } }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = downloadingPdf ? '#444' : '#757575'; }}
          >
            {downloadingPdf ? (
              <>
                <svg style={{ animation: 'spin 1s linear infinite' }} width="13" height="13" fill="none" viewBox="0 0 24 24">
                  <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                  <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generating...
              </>
            ) : (
              <>
                <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Download PDF
              </>
            )}
          </button>

          {isClient && invoice.status !== 'paid' && (
            <button
              onClick={() => setShowPayment(true)}
              className="btn-pay"
              style={{
                padding: '9px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 700,
                border: 'none', backgroundColor: '#F9A619', color: '#212121',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
              }}
            >
              <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Pay Now
            </button>
          )}
        </div>

        {/* Invoice card */}
        <div style={{
          backgroundColor: '#1A1A1A', border: '1px solid #1E1E1E',
          borderRadius: '20px', overflow: 'hidden',
        }}>
          {/* Invoice header */}
          <div
            className="invoice-header-section"
            style={{
              padding: '32px', borderBottom: '1px solid #1E1E1E',
              background: 'linear-gradient(135deg, #1E1E1E 0%, #1A1A1A 100%)',
            }}
          >
            <div className="invoice-header-top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '10px',
                    backgroundColor: 'rgba(249,166,25,0.1)', border: '1px solid rgba(249,166,25,0.2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px',
                  }}>
                    🧾
                  </div>
                  <div>
                    <p style={{ fontSize: '12px', color: '#555', marginBottom: '2px' }}>Invoice</p>
                    <p style={{ fontSize: '16px', fontWeight: 700, color: '#fff' }}>#{invoice.invoiceNumber}</p>
                  </div>
                </div>
                <h1 className="invoice-title-text" style={{ fontSize: '22px', fontWeight: 900, color: '#fff', letterSpacing: '-0.3px' }}>
                  {invoice.title}
                </h1>
              </div>
              <div className="invoice-amount-block" style={{ textAlign: 'right' }}>
                <span style={{
                  fontSize: '12px', fontWeight: 600, padding: '4px 12px', borderRadius: '20px',
                  backgroundColor: statusCfg.bg, color: statusCfg.color, border: `1px solid ${statusCfg.border}`,
                  display: 'inline-block', marginBottom: '12px',
                }}>
                  {statusCfg.label}
                </span>
                <p className="invoice-total-amount" style={{ fontSize: '32px', fontWeight: 900, color: '#fff' }}>
                  {formatCurrency(invoice.amount)}
                </p>
              </div>
            </div>

            {/* Dates */}
            <div className="invoice-dates" style={{ display: 'flex', gap: '32px', marginTop: '24px', flexWrap: 'wrap' }}>
              <div>
                <p style={{ fontSize: '11px', color: '#444', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '1px' }}>Issue Date</p>
                <p style={{ fontSize: '13px', color: '#fff', fontWeight: 500 }}>{formatDate(invoice.createdAt)}</p>
              </div>
              <div>
                <p style={{ fontSize: '11px', color: '#444', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '1px' }}>Due Date</p>
                <p style={{ fontSize: '13px', color: invoice.status === 'overdue' ? '#EF4444' : '#fff', fontWeight: 500 }}>
                  {formatDate(invoice.dueDate)}
                </p>
              </div>
              <div>
                <p style={{ fontSize: '11px', color: '#444', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '1px' }}>Billed To</p>
                <p style={{ fontSize: '13px', color: '#fff', fontWeight: 500 }}>{invoice.clientName}</p>
              </div>
            </div>
          </div>

          {/* Line items */}
          <div className="line-items-section" style={{ padding: '32px' }}>
            <h2 style={{ fontSize: '13px', fontWeight: 700, color: '#fff', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Line Items
            </h2>

            {/* Table header */}
            <div className="line-items-header" style={{
              display: 'grid', gridTemplateColumns: '1fr auto auto auto',
              gap: '16px', padding: '10px 0', borderBottom: '1px solid #222', marginBottom: '8px',
            }}>
              {['Description', 'Qty', 'Unit Price', 'Amount'].map((h) => (
                <p key={h} className={h !== 'Description' ? 'col-hide-mobile' : ''} style={{ fontSize: '11px', color: '#444', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', textAlign: h !== 'Description' ? 'right' : 'left' }}>
                  {h}
                </p>
              ))}
            </div>

            {/* Line item rows */}
            {invoice.lineItems && invoice.lineItems.length > 0 ? (
              invoice.lineItems.map((item, index) => (
                <div key={index} className="line-item-row" style={{
                  display: 'grid', gridTemplateColumns: '1fr auto auto auto',
                  gap: '16px', padding: '14px 0',
                  borderBottom: index < invoice.lineItems.length - 1 ? '1px solid #1E1E1E' : 'none',
                }}>
                  <p style={{ fontSize: '14px', color: '#9E9E9E' }}>{item.description}</p>
                  <p className="col-hide-mobile" style={{ fontSize: '14px', color: '#9E9E9E', textAlign: 'right' }}>{item.quantity || 1}</p>
                  <p className="col-hide-mobile" style={{ fontSize: '14px', color: '#9E9E9E', textAlign: 'right' }}>{formatCurrency(item.unitPrice || item.amount)}</p>
                  <p style={{ fontSize: '14px', color: '#fff', fontWeight: 600, textAlign: 'right' }}>{formatCurrency(item.amount)}</p>
                </div>
              ))
            ) : (
              <div style={{ padding: '24px 0', textAlign: 'center' }}>
                <p style={{ fontSize: '13px', color: '#444' }}>No line items</p>
              </div>
            )}

            {/* Total */}
            <div style={{
              display: 'flex', justifyContent: 'flex-end', marginTop: '16px',
              paddingTop: '16px', borderTop: '1px solid #222',
            }}>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '12px', color: '#555', marginBottom: '4px' }}>Total Amount</p>
                <p style={{ fontSize: '28px', fontWeight: 900, color: '#F9A619' }}>
                  {formatCurrency(invoice.amount)}
                </p>
              </div>
            </div>

            {/* Notes */}
            {invoice.notes && invoice.status !== 'paid' && (
              <div style={{ marginTop: '24px', padding: '16px', backgroundColor: '#212121', borderRadius: '12px', border: '1px solid #272727' }}>
                <p style={{ fontSize: '11px', color: '#444', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '6px' }}>Notes</p>
                <p style={{ fontSize: '13px', color: '#757575', lineHeight: 1.6 }}>{invoice.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Payment modal — client only */}
        {showPayment && isClient && (
          <div style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000, padding: '20px',
          }}>
            <div className="payment-modal" style={{
              backgroundColor: '#1A1A1A', border: '1px solid #272727',
              borderRadius: '20px', padding: '32px', maxWidth: '480px', width: '100%',
              maxHeight: '90vh', overflowY: 'auto',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 900, color: '#fff' }}>Complete Payment</h2>
                <button
                  onClick={handleClosePayment}
                  style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer', padding: '4px' }}
                >
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>

              <div style={{ backgroundColor: '#212121', borderRadius: '12px', padding: '20px', marginBottom: '20px', border: '1px solid #272727' }}>
                <p style={{ fontSize: '13px', color: '#555', marginBottom: '8px' }}>Amount Due</p>
                <p style={{ fontSize: '28px', fontWeight: 900, color: '#F9A619' }}>{formatCurrency(invoice.amount)}</p>
                <p style={{ fontSize: '12px', color: '#444', marginTop: '4px' }}>Invoice #{invoice.invoiceNumber}</p>
              </div>

              <div style={{ backgroundColor: 'rgba(249,166,25,0.05)', border: '1px solid rgba(249,166,25,0.15)', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
                <p style={{ fontSize: '13px', color: '#9E9E9E', lineHeight: 1.6 }}>
                  Please upload a screenshot of your payment confirmation below. Our team will verify and mark your invoice as paid within 24 hours.
                </p>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#616161', textTransform: 'uppercase', letterSpacing: '1.5px', display: 'block', marginBottom: '8px' }}>
                  Upload Payment Screenshot
                </label>

                {!previewUrl ? (
                  <div
                    style={{
                      border: '2px dashed #272727', borderRadius: '12px', padding: '32px',
                      textAlign: 'center', cursor: 'pointer', transition: 'border-color 0.15s',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#F9A619'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#272727'; }}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <svg width="24" height="24" fill="none" stroke="#555" strokeWidth="1.5" viewBox="0 0 24 24" style={{ margin: '0 auto 8px' }}>
                      <path d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <p style={{ fontSize: '13px', color: '#555' }}>Click to upload or drag and drop</p>
                    <p style={{ fontSize: '11px', color: '#444', marginTop: '4px' }}>PNG, JPG up to 10MB</p>
                  </div>
                ) : (
                  <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', border: '1px solid #272727' }}>
                    <img
                      src={previewUrl}
                      alt="Payment screenshot"
                      style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', display: 'block' }}
                    />
                    <div style={{
                      position: 'absolute', bottom: 0, left: 0, right: 0,
                      padding: '10px 14px', backgroundColor: 'rgba(0,0,0,0.7)',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    }}>
                      <p style={{ fontSize: '12px', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>
                        {selectedFile?.name}
                      </p>
                      <button
                        onClick={() => { setSelectedFile(null); setPreviewUrl(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                        style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', fontSize: '12px', fontWeight: 600, flexShrink: 0 }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={handleClosePayment}
                  disabled={submitting}
                  style={{
                    flex: 1, padding: '11px', borderRadius: '12px', fontSize: '13px', fontWeight: 600,
                    border: '1px solid #272727', backgroundColor: 'transparent', color: '#757575',
                    cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.5 : 1,
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitPayment}
                  disabled={submitting || !selectedFile}
                  style={{
                    flex: 2, padding: '11px', borderRadius: '12px', fontSize: '13px', fontWeight: 700,
                    border: 'none',
                    backgroundColor: !selectedFile ? '#555' : submitting ? '#c47d0e' : '#F9A619',
                    color: !selectedFile ? '#333' : '#212121',
                    cursor: submitting || !selectedFile ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  }}
                >
                  {submitting ? (
                    <>
                      <svg style={{ animation: 'spin 1s linear infinite' }} width="14" height="14" fill="none" viewBox="0 0 24 24">
                        <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                        <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Submitting...
                    </>
                  ) : 'Submit Payment'}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        /* ── Tablet (≤768px) ── */
        @media (max-width: 768px) {
          .invoice-header-section { padding: 24px !important; }
          .line-items-section { padding: 24px !important; }
          .invoice-dates { gap: 20px !important; margin-top: 20px !important; }
          .invoice-total-amount { font-size: 26px !important; }
          .action-bar { margin-bottom: 16px !important; }
        }

        /* ── Phone (≤480px) ── */
        @media (max-width: 480px) {
          /* Action buttons — full width stacked */
           .action-bar {
    flex-direction: row !important;
    justify-content: flex-end !important;
    gap: 8px !important;
    margin-bottom: 14px !important;
  }
  .btn-download {
    width: auto !important;
    padding: 7px 10px !important;
    font-size: 11px !important;
  }
  .btn-pay {
    width: auto !important;
    padding: 7px 12px !important;
    font-size: 11px !important;
  }
}

          /* Invoice header */
          .invoice-header-section { padding: 18px !important; }
          .invoice-header-top {
            flex-direction: column !important;
            gap: 12px !important;
          }
          .invoice-amount-block { text-align: left !important; }
          .invoice-title-text { font-size: 17px !important; }
          .invoice-total-amount { font-size: 24px !important; }
          .invoice-dates {
            gap: 14px !important;
            margin-top: 16px !important;
            flex-wrap: wrap !important;
          }
          .invoice-dates > div { min-width: calc(50% - 7px) !important; }

          /* Line items — collapse to 2 columns (Description + Amount only) */
          .line-items-section { padding: 16px !important; }
          .line-items-header {
            grid-template-columns: 1fr auto !important;
            gap: 8px !important;
          }
          .line-item-row {
            grid-template-columns: 1fr auto !important;
            gap: 8px !important;
          }
          .col-hide-mobile { display: none !important; }

          /* Payment modal */
          .payment-modal { padding: 20px !important; border-radius: 16px !important; }
        }
      `}</style>
    </Layout>
  );
}