// ─── USER ────────────────────────────────────────────────────────────────────

export type UserRole = 'client' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  companyName?: string;
  phone?: string;
  avatarUrl?: string;
  isActive: boolean;
  invitedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Invite {
  id: string;
  email: string;
  token: string;
  invitedBy: string; // admin userId
  used: boolean;
  expiresAt: Date;
  createdAt: Date;
}

// ─── SERVICE ─────────────────────────────────────────────────────────────────

export type ServiceStatus = 'active' | 'paused' | 'cancelled';

export type ServiceCategory =
  | 'web-development'
  | 'mobile-development'
  | 'seo'
  | 'ui-ux-design'
  | 'maintenance'
  | 'consulting'
  | 'other';

export interface Service {
  id: string;
  clientId: string;
  name: string;
  category: ServiceCategory;
  status: ServiceStatus;
  description: string;
  deliverables: string[];
  monthlyCost: number;
  startDate: Date;
  nextBillingDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

// ─── REQUESTS ─────────────────────────────────────────────────────────────────

export type RequestStatus =
  | 'submitted'
  | 'in-review'
  | 'in-progress'
  | 'completed'
  | 'cancelled';

export type RequestPriority = 'low' | 'medium' | 'high';

export interface EditRequest {
  id: string;
  clientId: string;
  serviceId: string;
  serviceName: string;
  title: string;
  description: string;
  status: RequestStatus;
  priority: RequestPriority;
  attachments: Attachment[];
  comments: Comment[];
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}

export interface Comment {
  id: string;
  requestId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  content: string;
  attachments: Attachment[];
  createdAt: Date;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  size: number;
  type: string;
}

// ─── INVOICES ─────────────────────────────────────────────────────────────────

export type InvoiceStatus = 'paid' | 'unpaid' | 'overdue';

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: InvoiceStatus;
  dueDate: Date;
  paidAt?: Date;
  paymentScreenshotUrl?: string;
  remindersSent: number[]; // days: [3, 7, 14]
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── PRICING ──────────────────────────────────────────────────────────────────

export type PlanChangeStatus = 'pending' | 'approved' | 'rejected';

export interface Plan {
  id: string;
  clientId: string;
  name: string;
  description: string;
  monthlyTotal: number;
  services: Service[];
  addOns: AddOn[];
  createdAt: Date;
  updatedAt: Date;
}

export interface AddOn {
  id: string;
  name: string;
  description: string;
  price: number;
  isActive: boolean;
}

export interface PlanChangeRequest {
  id: string;
  clientId: string;
  type: 'upgrade' | 'downgrade' | 'addon';
  description: string;
  status: PlanChangeStatus;
  requestedAt: Date;
  reviewedAt?: Date;
  reviewedBy?: string;
}

// ─── MESSAGES ─────────────────────────────────────────────────────────────────

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  content: string;
  attachments: Attachment[];
  readBy: string[]; // userIds
  createdAt: Date;
}

export interface MessageThread {
  id: string;
  clientId: string;
  clientName: string;
  subject: string;
  lastMessage?: string;
  lastMessageAt?: Date;
  unreadCount: number;
  participants: string[]; // userIds
  createdAt: Date;
}

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────────

export type NotificationType =
  | 'request-update'
  | 'new-message'
  | 'invoice-created'
  | 'invoice-overdue'
  | 'plan-change'
  | 'general';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  link?: string;
  createdAt: Date;
}

// ─── AUDIT LOG ────────────────────────────────────────────────────────────────

export interface AuditLog {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  targetType: 'user' | 'invoice' | 'request' | 'service' | 'message' | 'plan';
  targetId: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

// ─── ANALYTICS ────────────────────────────────────────────────────────────────

export interface Analytics {
  mrr: number;
  activeClients: number;
  openRequests: number;
  overdueInvoices: number;
  mrrHistory: { month: string; value: number }[];
}