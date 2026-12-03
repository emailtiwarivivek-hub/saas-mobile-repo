export type Business = { id: string; name: string; vertical: string };
export type Me = {
  user: { name: string; permissions: string[] | null };
  tenant: Business & { currency: string; timezone: string };
  orgs: (Business & { role: string })[];
};
