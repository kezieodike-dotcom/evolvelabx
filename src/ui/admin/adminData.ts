import type { Content } from '../../content';

export type StaffContent = Content & { updated_at?: string; workingDraft?: Content };
export type StaffLead = {
  id: string;
  name: string;
  company?: string;
  email: string;
  country?: string;
  interest: string;
  message: string;
  date?: string;
  time?: string;
  timezone?: string;
  source: string;
  project?: string;
  intent?: string;
  budget?: string;
  campaign?: string;
  referralOrganizationId?: string;
  created_at: string;
  version: number;
  bookingStatus?: string;
  followUp?: string;
  firstReply?: string;
  orgId?: string;
  projectId?: string;
  owner: string;
  status: string;
};

export const enquiryStatuses = ['new', 'assigned', 'contacted', 'qualified', 'closed'] as const;
export const statusLabels: Record<string, string> = {
  draft: 'Draft', published: 'Published', archived: 'Archived', new: 'New',
  assigned: 'Assigned', contacted: 'Contacted', qualified: 'Qualified', closed: 'Closed',
};

export const shortDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });

export function initials(name: string) {
  return name.trim().split(/[\s.@_-]+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase();
}
