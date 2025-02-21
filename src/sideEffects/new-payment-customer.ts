import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {type Logger, adapter as adapterSDK} from '@basaldev/blocks-backend-sdk';
import partial from 'lodash.partial';
import {Organization} from '@basaldev/blocks-default-adapter-api';
import {createStripeAPI} from './index';
import {ApplicationUserInfoCustomFields, OrganizationResponse} from '../types';

export const createPaymentCustomerHandler = async (
  adapter: defaultAdapter.OrganizationDefaultAdapter,
  logger: Logger,
  context: adapterSDK.AdapterHandlerContext,
  response: adapterSDK.AdapterHandlerResponse,
) => {
  const stripeAPI = createStripeAPI();
  const organization = response.data as OrganizationResponse;
  const org = response.data as Organization;

  const applicationUserInfo = org.customFields
    ?.application_user_info as ApplicationUserInfoCustomFields;
  if (!applicationUserInfo) {
    logger.warn('Organization admin not found');
    return response;
  }
  if (org.customFields?.payment_customer_id) {
    logger.info('Payment customer already exists');
    return response;
  }
  try {
    const customer = await stripeAPI.customers.create({
      name: org.name,
      email: applicationUserInfo.contact_email_address,
      metadata: {
        organization_id: organization.id,
      },
    });
    await adapter.dataServices.organization.updateOrganization(
      organization.id,
      {
        customFields: {
          ...organization.customFields,
          needs_payment_method_setup: false,
          payment_customer_id: customer.id,
        },
      },
    );
  } catch (error) {
    logger.error('Error creating payment customer', error);
  }
  return response;
};

export async function createPaymentCustomer(
  adapter: defaultAdapter.OrganizationDefaultAdapter,
): Promise<defaultAdapter.OrganizationDefaultAdapter> {
  return adapterSDK.addHandlerSideEffect(
    adapter,
    'createOrganization',
    partial(createPaymentCustomerHandler, adapter),
  );
}
