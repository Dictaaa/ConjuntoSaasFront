import { CompanyRef, ComplexRef } from './complex';

export interface Membership {
  membershipId: string;
  roleCode: string;
  roleName: string;
  scope: string;
  isDefault: boolean;
  complex: ComplexRef | null;
  company: CompanyRef | null;
}