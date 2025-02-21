import {defaultAdapter} from '@basaldev/blocks-organization-service';

export type CustomFieldsValidator = (
  a: defaultAdapter.OrganizationDefaultAdapter,
) => defaultAdapter.OrganizationDefaultAdapter;

export interface ApplicationUserInfoCustomFields {
  contact_name: string;
  contact_email_address: string;
  contact_phone_number: string;
  agree_to_terms_of_use: boolean;
}

export interface OrganizationCustomFields {
  application_user_info: ApplicationUserInfoCustomFields;
  capital_range: string;
  representative_person_name: string;
  establishment_year: number;
  establishment_month: number;
  establishment_date: string;
  industry: string;
  industry_category: string;
  business_operations: string;
  upcoming_hiring_positions: string;
  company_registration_form_completed: boolean;
  application_approval_date: string;
  payment_customer_id: string;
  needs_payment_method_setup: boolean;
  subscription_status: string;
  subscription_id: string;
}

export type OrganizationResponse = defaultAdapter.OrganizationResponse & {
  customFields: OrganizationCustomFields;
};
