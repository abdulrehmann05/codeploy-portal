import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firebase/collections';
import { getSession } from '@/lib/auth';
import { renderToBuffer, Document, Page, Text, View, StyleSheet, Font, Image } from '@react-pdf/renderer';
import path from 'path';
import fs from 'fs';

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 10,
    backgroundColor: '#FFFFFF',
    padding: 48,
    color: '#1a1a1a',
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 40,
    paddingBottom: 28,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  brandBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
  },
  brandName: {
    fontSize: 16,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
  },
  brandSub: {
    fontSize: 9,
    color: '#9CA3AF',
    marginTop: 2,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  invoiceLabel: {
    fontSize: 9,
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  invoiceNumber: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
    marginBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
  },

  // Title section
  titleSection: {
    marginBottom: 32,
  },
  invoiceTitle: {
    fontSize: 22,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
    marginBottom: 20,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 32,
  },
  metaBlock: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 8,
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  metaValue: {
    fontSize: 11,
    color: '#111827',
    fontFamily: 'Helvetica-Bold',
  },
  metaValueOverdue: {
    fontSize: 11,
    color: '#EF4444',
    fontFamily: 'Helvetica-Bold',
  },

  // Divider
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    marginVertical: 24,
  },

  // Line items table
  tableSection: {
    marginBottom: 24,
  },
  tableSectionTitle: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 6,
    marginBottom: 4,
  },
  tableHeaderText: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tableRowLast: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  colDescription: { flex: 1 },
  colQty: { width: 40, textAlign: 'right' },
  colUnitPrice: { width: 80, textAlign: 'right' },
  colAmount: { width: 80, textAlign: 'right' },
  cellText: {
    fontSize: 10,
    color: '#374151',
  },
  cellTextBold: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
  },

  // Total
  totalSection: {
    alignItems: 'flex-end',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 2,
    borderTopColor: '#E5E7EB',
  },
  totalLabel: {
    fontSize: 9,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  totalAmount: {
    fontSize: 28,
    fontFamily: 'Helvetica-Bold',
    color: '#F9A619',
  },

  // Notes
  notesSection: {
    marginTop: 28,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  notesLabel: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  notesText: {
    fontSize: 10,
    color: '#6B7280',
    lineHeight: 1.6,
  },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 40,
    left: 48,
    right: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  footerText: {
    fontSize: 8,
    color: '#9CA3AF',
  },
  footerBrand: {
    fontSize: 8,
    color: '#F9A619',
    fontFamily: 'Helvetica-Bold',
  },
});

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  });
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function getStatusStyle(status: string) {
  switch (status) {
    case 'paid':
      return { backgroundColor: '#DCFCE7', color: '#16A34A' };
    case 'overdue':
      return { backgroundColor: '#FEE2E2', color: '#DC2626' };
    default:
      return { backgroundColor: '#FEF3C7', color: '#D97706' };
  }
}

// Read logo once at module level so it's not re-read on every request
const logoBuffer = fs.readFileSync(path.join(process.cwd(), 'public', 'logo.png'));

function InvoicePDF({ invoice }: { invoice: any }) {
  const statusStyle = getStatusStyle(invoice.status);
  const statusLabel = invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1);

  return (
    <Document>
      <Page size="A4" style={styles.page}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.brandBlock}>
            {/* Logo from public/logo.png */}
            <Image src={logoBuffer} style={styles.logoBox} />
            <View>
              <Text style={styles.brandName}>Codeploy</Text>
              <Text style={styles.brandSub}>Client Portal</Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            <Text style={styles.invoiceLabel}>Invoice</Text>
            <Text style={styles.invoiceNumber}>#{invoice.invoiceNumber}</Text>
            <View style={[styles.statusBadge, { backgroundColor: statusStyle.backgroundColor }]}>
              <Text style={{ color: statusStyle.color, fontSize: 9, fontFamily: 'Helvetica-Bold' }}>
                {statusLabel}
              </Text>
            </View>
          </View>
        </View>

        {/* Title + Meta */}
        <View style={styles.titleSection}>
          <Text style={styles.invoiceTitle}>{invoice.title}</Text>
          <View style={styles.metaRow}>
            <View style={styles.metaBlock}>
              <Text style={styles.metaLabel}>Issue Date</Text>
              <Text style={styles.metaValue}>{formatDate(invoice.createdAt)}</Text>
            </View>
            <View style={styles.metaBlock}>
              <Text style={styles.metaLabel}>Due Date</Text>
              <Text style={invoice.status === 'overdue' ? styles.metaValueOverdue : styles.metaValue}>
                {formatDate(invoice.dueDate)}
              </Text>
            </View>
            <View style={styles.metaBlock}>
              <Text style={styles.metaLabel}>Billed To</Text>
              <Text style={styles.metaValue}>{invoice.clientName}</Text>
            </View>
            <View style={styles.metaBlock}>
              <Text style={styles.metaLabel}>Total Amount</Text>
              <Text style={[styles.metaValue, { color: '#F9A619' }]}>{formatCurrency(invoice.amount)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Line Items */}
        <View style={styles.tableSection}>
          <Text style={styles.tableSectionTitle}>Line Items</Text>

          {/* Table header */}
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.colDescription]}>Description</Text>
            <Text style={[styles.tableHeaderText, styles.colQty]}>Qty</Text>
            <Text style={[styles.tableHeaderText, styles.colUnitPrice]}>Unit Price</Text>
            <Text style={[styles.tableHeaderText, styles.colAmount]}>Amount</Text>
          </View>

          {/* Rows */}
          {invoice.lineItems && invoice.lineItems.map((item: any, index: number) => (
            <View
              key={index}
              style={index < invoice.lineItems.length - 1 ? styles.tableRow : styles.tableRowLast}
            >
              <Text style={[styles.cellText, styles.colDescription]}>{item.description}</Text>
              <Text style={[styles.cellText, styles.colQty]}>{item.quantity || 1}</Text>
              <Text style={[styles.cellText, styles.colUnitPrice]}>{formatCurrency(item.unitPrice || item.amount)}</Text>
              <Text style={[styles.cellTextBold, styles.colAmount]}>{formatCurrency(item.amount)}</Text>
            </View>
          ))}
        </View>

        {/* Total */}
        <View style={styles.totalSection}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <Text style={styles.totalAmount}>{formatCurrency(invoice.amount)}</Text>
        </View>

        {/* Notes */}
        {invoice.notes && invoice.status !== 'paid' && (
          <View style={styles.notesSection}>
            <Text style={styles.notesLabel}>Notes</Text>
            <Text style={styles.notesText}>{invoice.notes}</Text>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            Invoice #{invoice.invoiceNumber} · Generated {formatDate(new Date().toISOString())}
          </Text>
          <Text style={styles.footerBrand}>Codeploy</Text>
        </View>

      </Page>
    </Document>
  );
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const doc = await adminDb.collection(COLLECTIONS.INVOICES).doc(id).get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const invoice = { id: doc.id, ...doc.data() };

    // Clients can only download their own invoices
    if (session.role !== 'admin' && (invoice as any).clientId !== session.uid) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const buffer = await renderToBuffer(<InvoicePDF invoice={invoice} />);
    const uint8Array = new Uint8Array(buffer);

    return new NextResponse(uint8Array, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="invoice-${(invoice as any).invoiceNumber}.pdf"`,
        'Content-Length': uint8Array.length.toString(),
      },
    });
  } catch (error) {
    console.error('PDF generation error:', error);
    return NextResponse.json({ error: 'Failed to generate PDF' }, { status: 500 });
  }
}