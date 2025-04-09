import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {type Logger, adapter as adapterSDK} from '@basaldev/blocks-backend-sdk';

import partial from 'lodash.partial';
import {Organization} from '@basaldev/blocks-default-adapter-api';
import {getEnvString} from '../helper';
import {createStripeAPI} from './index';
import {DateTime} from 'luxon';
import {ApplicationUserInfoCustomFields, OrganizationResponse} from '../types';

export const setSubscriptionDataHandler = async (
  adapter: defaultAdapter.OrganizationDefaultAdapter,
  logger: Logger,
  context: adapterSDK.AdapterHandlerContext,
  response: adapterSDK.AdapterHandlerResponse,
  prefetchedData: defaultAdapter.Organization | null,
) => {
  const stripeAPI = createStripeAPI();
  const organization = response.data as OrganizationResponse;
  const org = prefetchedData as Organization;
  const trialMonths = Number(
    getEnvString('ADAPTER_CUSTOM_FREE_TRIAL_PERIOD_IN_MONTHS', ''),
  );
  const applicationUserInfo = org.customFields
    ?.application_user_info as ApplicationUserInfoCustomFields;
  // Set the customer ID for the organization
  let customerId: string = organization.customFields.payment_customer_id;

  logger.info(
    'Setting subscription data for organization',
    organization.id,
    customerId,
  );
  if (!customerId) {
    const customerSearch = await stripeAPI.customers.search({
      query: `metadata['organization_id']:'${organization.id}'`,
    });
    if (customerSearch?.data?.[0]) {
      customerId = customerSearch.data?.[0]?.id;
    } else {
      const customer = await stripeAPI.customers.create({
        name: org.name,
        email: applicationUserInfo.contact_email_address,
        metadata: {
          organization_id: organization.id,
        },
      });
      customerId = customer.id;
    }
  }
  logger.info(
    'Status Update:',
    context.body.auditStatus,
    org.auditStatus,
    context.reqInfo.method,
  );
  if (
    org.auditStatus !== defaultAdapter.AUDIT_STATUS_APPROVED &&
    context.body.auditStatus === defaultAdapter.AUDIT_STATUS_APPROVED
  ) {
    try {
      const subscription = await stripeAPI.subscriptions.create({
        customer: customerId,
        payment_behavior: 'default_incomplete',
        collection_method: 'charge_automatically',
        items: [
          {
            price: getEnvString('ADAPTER_CUSTOM_SUBSCRIPTION_PRICE_ID', ''),
          },
        ],
        metadata: {
          organization_id: organization.id,
        },
        trial_period_days: isNaN(trialMonths)
          ? 1
          : Number(
              DateTime.now().plus({months: trialMonths}).diffNow('days').days.toFixed(0),
            ),
        trial_settings: {
          end_behavior: {
            missing_payment_method: 'pause',
          },
        },
      });
      await adapter.dataServices.organization.updateOrganization(
        organization.id,
        {
          customFields: {
            ...organization.customFields,
            payment_customer_id: customerId,
            subscription_id: subscription.id,
            subscription_status: subscription.status,
          },
        },
      );
    } catch (error) {
      logger.error('Error creating payment subscription', error);
    }
  }

  return response;
};

export async function setSubscriptionData(
  adapter: defaultAdapter.OrganizationDefaultAdapter,
): Promise<defaultAdapter.OrganizationDefaultAdapter> {
  return adapterSDK.addHandlerSideEffect(
    adapter,
    'updateOrganization',
    partial(setSubscriptionDataHandler, adapter),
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
