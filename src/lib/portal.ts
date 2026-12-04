export type PortalProfile = {
  person_id: string; tenant_id: string; business: string; vertical: string; currency: string;
  timezone: string; kind: string; name: string; relation: 'self' | 'guardian';
};
export type PortalMe = { email: string; profiles: PortalProfile[] };
