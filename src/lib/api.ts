import { API_URL } from './config';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
};

/** Thin fetch wrapper: JSON in, JSON out, server error messages preserved. */
export async function request<T>(path: string, options: Options = {}): Promise<T> {
  const { method = 'GET', body, token, signal } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch {
    throw new ApiError(
      'Cannot reach the TempWage server. Check that it is running.',
      0,
    );
  }

  const text = await response.text();
  const payload = text ? safeParse(text) : {};

  if (!response.ok) {
    const message =
      (payload as { error?: string })?.error ?? `Request failed (${response.status}).`;
    throw new ApiError(message, response.status);
  }

  return payload as T;
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

/* ─────────────────────────────────────────────────────────────── types */

export type Role = 'worker' | 'employer' | 'admin';

export type User = {
  id: number;
  role: Role;
  name: string;
  mobile: string;
  email: string | null;
  city: string | null;
  status: 'active' | 'suspended';
  createdAt: string;
  completedJobs?: number;
};

export type WorkerProfile = {
  skills: string[];
  experience: string;
  availability: string[];
  rating: number;
  completedJobs: number;
};

export type Job = {
  id: number;
  title: string;
  category: string;
  area: string;
  city: string;
  distanceKm: number;
  payAmount: number;
  payUnit: 'day' | 'month';
  duration: 'One-day' | 'Short-term' | 'One-month';
  startsOn: string;
  hours: string;
  description: string;
  status: string;
  createdAt: string;
  employer?: string;
  businessId: number;
  verifiedEmployer: boolean;
  applicantCount?: number;
  myApplication?: Application | null;
};

export type Application = {
  id: number;
  jobId: number;
  status: 'applied' | 'shortlisted' | 'accepted' | 'declined' | 'completed';
  createdAt: string;
  workerId: number;
  workerName?: string;
  workerRating?: number;
  workerCompletedJobs?: number;
  job?: Job;
};

export type Business = {
  id: number;
  name: string;
  category: string;
  area: string;
  city: string;
  contactName: string;
  registrationNo: string;
  document: string;
  verificationStatus: 'pending' | 'approved' | 'needs_document';
  submittedAt: string;
  checklist: { label: string; done: boolean }[];
};

export type Report = {
  id: number;
  reference: string;
  reason: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'open' | 'escalated' | 'resolved';
  detail: string;
  reporterRole: string;
  relatedListing: string | null;
  createdAt: string;
};

export type Dispute = {
  id: number;
  caseRef: string;
  amount: number;
  reason: string;
  status: 'under_review' | 'awaiting_evidence' | 'resolved_worker' | 'resolved_employer';
  workerName: string | null;
  businessName: string | null;
  jobTitle: string | null;
  createdAt: string;
  timeline: { time: string; event: string }[];
};

export type Conversation = {
  id: number;
  jobId: number;
  jobTitle: string;
  workerId: number;
  employerId: number;
  counterpartName: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
};

export type Message = {
  id: number;
  conversationId: number;
  senderId: number;
  senderName?: string;
  body: string;
  createdAt: string;
};

export type AdminStats = {
  stats: { allUsers: number; activeWorkers: number; verifiedEmployers: number; flagged: number };
  queues: { verification: number; reports: number; disputes: number; moderation: number };
};

export type Analytics = {
  period: string;
  kpis: { label: string; value: string; caption: string }[];
  completions: { day: string; total: number }[];
  workMix: { label: string; share: number }[];
};

/* ───────────────────────────────────────────────────────────── helpers */

export const formatPay = (job: Pick<Job, 'payAmount' | 'payUnit'>) =>
  `₹${job.payAmount.toLocaleString('en-IN')} / ${job.payUnit}`;

export const STATUS_LABEL: Record<string, string> = {
  applied: 'Applied',
  shortlisted: 'Shortlisted',
  accepted: 'Accepted',
  declined: 'Declined',
  completed: 'Completed',
  pending: 'Pending review',
  approved: 'Approved',
  needs_document: 'Needs document',
  needs_review: 'Needs review',
  live: 'Live',
  removed: 'Removed',
  filled: 'Filled',
  open: 'Open',
  escalated: 'Escalated',
  resolved: 'Resolved',
  under_review: 'Under review',
  awaiting_evidence: 'Awaiting evidence',
  resolved_worker: 'Resolved for worker',
  resolved_employer: 'Resolved for employer',
  active: 'Active',
  suspended: 'Suspended',
};
