export type SoftwareBrief = {
  organizationName: string;
  contactRole: string;
  contactMethod: string;
  title: string;
  problem: string;
  users: string;
  buildType: string;
  tools: string;
  exampleUrl: string;
  priority: string;
  targetDate: string;
  budget: string;
  dependencies: string;
};

export type SoftwareRequestStatus = 'draft' | 'submitted' | 'reviewing' | 'needs_input' | 'proposal' | 'kickoff' | 'started' | 'closed' | 'withdrawn';

export type SoftwareRequestSummary = {
  id: string;
  reference: string;
  status: SoftwareRequestStatus;
  statusLabel: string;
  orgId: string | null;
  title: string;
  organizationName: string;
  updatedAt: string;
  submittedAt: string | null;
  projectId: string | null;
  owner: string;
  version: number;
  followUp?: string;
  agreement?: string;
  contact?: { name: string; email: string } | null;
};

export type SoftwareProposal = {
  revision: number;
  kind: 'Build' | 'Discovery';
  scope: string;
  assumptions: string;
  timing: string;
  terms: string;
};

export type SoftwareRequest = SoftwareRequestSummary & {
  brief: SoftwareBrief;
  step: number;
  canRespond: boolean;
  activity: Array<{
    id: number;
    kind: string;
    actor: string;
    message: string;
    visibility: 'client' | 'staff';
    proposalRevision: number;
    createdAt: string;
  }>;
  proposals: SoftwareProposal[];
};

export const softwareBriefLabels: Array<[keyof SoftwareBrief, string]> = [
  ['organizationName', 'Organisation'], ['title', 'Working title'], ['problem', 'What should it solve?'],
  ['users', 'Who will use it?'], ['priority', 'What should improve first?'], ['buildType', 'Type of software'],
  ['tools', 'Tools you already use'], ['exampleUrl', 'Reference link'], ['targetDate', 'Preferred date'],
  ['budget', 'Budget range'], ['dependencies', 'Dependencies'], ['contactRole', 'Contact role'], ['contactMethod', 'Preferred contact method'],
];

export const projectDate = (value: string) => new Intl.DateTimeFormat('en-NG', {
  timeZone: 'Africa/Lagos', day: 'numeric', month: 'short', year: 'numeric',
}).format(new Date(value));
