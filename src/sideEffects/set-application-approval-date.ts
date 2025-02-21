import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {type Logger, adapter as adapterSDK} from '@basaldev/blocks-backend-sdk';
import partial from 'lodash.partial';
import {Organization} from '@basaldev/blocks-default-adapter-api';
import {OrganizationResponse} from '../types';

export const setApplicationApprovalDateHandler = async (
  adapter: defaultAdapter.OrganizationDefaultAdapter,
  logger: Logger,
  context: adapterSDK.AdapterHandlerContext,
  response: adapterSDK.AdapterHandlerResponse,
  prefetchedData: defaultAdapter.Organization | null,
) => {
  const organization = response.data as OrganizationResponse;
  const org = prefetchedData as Organization;
  if (
    org.auditStatus !== defaultAdapter.AUDIT_STATUS_APPROVED &&
    context.body.auditStatus === defaultAdapter.AUDIT_STATUS_APPROVED
  ) {
    await adapter.dataServices.organization.updateOrganization(
      organization.id,
      {
        customFields: {
          ...organization.customFields,
          application_approval_date: new Date(),
        },
      },
    );
  }
  return response;
};

export async function setApplicationApprovalDate(
  adapter: defaultAdapter.OrganizationDefaultAdapter,
): Promise<defaultAdapter.OrganizationDefaultAdapter> {
  return adapterSDK.addHandlerSideEffect(
    adapter,
    'updateOrganization',
    partial(setApplicationApprovalDateHandler, adapter),
    async (_logger, context) => {
      const orgId = context.params?.orgId;
      if (!orgId) {
        throw new Error('Organization ID is required');
      }
      const org =
        await adapter.dataServices.organization.getOrganization(orgId);
      if (!org) {
        throw new Error(`Organization with ID ${orgId} not found`);
      }
      return org;
    },
  );
}
