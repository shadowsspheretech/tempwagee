/** Maps database rows (snake_case) to the camelCase shapes the app consumes. */

export const toUser = (r) => r && ({
  id: r.id,
  role: r.role,
  name: r.name,
  mobile: r.mobile,
  email: r.email,
  city: r.city,
  status: r.status,
  createdAt: r.created_at,
});

export const toWorkerProfile = (r) => r && ({
  skills: JSON.parse(r.skills ?? '[]'),
  experience: r.experience ?? '',
  availability: JSON.parse(r.availability ?? '[]'),
  rating: r.rating ?? 0,
  completedJobs: r.completed_jobs ?? 0,
});

export const toJob = (r) => r && ({
  id: r.id,
  title: r.title,
  category: r.category,
  area: r.area,
  city: r.city,
  distanceKm: r.distance_km,
  payAmount: r.pay_amount,
  payUnit: r.pay_unit,
  duration: r.duration,
  startsOn: r.starts_on,
  hours: r.hours,
  description: r.description,
  status: r.status,
  createdAt: r.created_at,
  employer: r.business_name ?? undefined,
  businessId: r.business_id,
  verifiedEmployer: r.verification_status === 'approved',
  applicantCount: r.applicant_count ?? undefined,
});

export const toBusiness = (r) => r && ({
  id: r.id,
  name: r.name,
  category: r.category,
  area: r.area,
  city: r.city,
  contactName: r.contact_name,
  registrationNo: r.registration_no,
  document: r.document,
  verificationStatus: r.verification_status,
  submittedAt: r.submitted_at,
  checklist: [
    { label: 'Registration document received', done: !!r.doc_received },
    { label: 'Contact number confirmed', done: !!r.contact_confirmed },
    { label: 'Business address supplied', done: !!r.address_supplied },
  ],
});

export const toApplication = (r) => r && ({
  id: r.id,
  jobId: r.job_id,
  status: r.status,
  createdAt: r.created_at,
  workerId: r.worker_id,
  workerName: r.worker_name ?? undefined,
  workerRating: r.worker_rating ?? undefined,
  workerCompletedJobs: r.worker_completed ?? undefined,
  job: r.title ? toJob(r) : undefined,
});

export const toReport = (r) => r && ({
  id: r.id,
  reference: r.reference,
  reason: r.reason,
  priority: r.priority,
  status: r.status,
  detail: r.detail,
  reporterRole: r.reporter_role,
  relatedListing: r.related_listing ?? null,
  createdAt: r.created_at,
});

export const toDispute = (r, events = []) => r && ({
  id: r.id,
  caseRef: r.case_ref,
  amount: r.amount,
  reason: r.reason,
  status: r.status,
  workerName: r.worker_name ?? null,
  businessName: r.business_name ?? null,
  jobTitle: r.job_title ?? null,
  createdAt: r.created_at,
  timeline: events.map((e) => ({ time: e.time_label, event: e.event })),
});

export const toMessage = (r) => r && ({
  id: r.id,
  conversationId: r.conversation_id,
  senderId: r.sender_id,
  senderName: r.sender_name ?? undefined,
  body: r.body,
  createdAt: r.created_at,
});

export const toConversation = (r) => r && ({
  id: r.id,
  jobId: r.job_id,
  jobTitle: r.job_title,
  workerId: r.worker_id,
  employerId: r.employer_id,
  counterpartName: r.counterpart_name,
  lastMessage: r.last_message ?? null,
  lastMessageAt: r.last_message_at ?? null,
});
