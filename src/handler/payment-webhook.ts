/* eslint-disable no-case-declarations */
import {type Logger} from '@basaldev/blocks-backend-sdk';
import {AdapterHandlerContext} from '@basaldev/blocks-backend-sdk/dist/adapter';
import {defaultAdapter} from '@basaldev/blocks-organization-service';
import stripe from 'stripe';
import {sendPaymentComplete} from '../emails/send-payment-complete';
import {sendPaymentDetailsNeeded} from '../emails/send-payment-details-needed';
import {sendPaymentFailed} from '../emails/send-payment-failed';

const needsPaymentUpdating = (subscriptionUpdatedData: stripe.Subscription) => {
  return !['active', 'trialing'].includes(
    subscriptionUpdatedData.status,
  );
};

export function createWebhookHandler(
  adapter: defaultAdapter.OrganizationDefaultAdapter,
) {
  return async (logger: Logger, context: AdapterHandlerContext) => {
    const event = context.body as stripe.Event;
    const dataService = adapter.dataServices.organization;
    const data = event.data.object;

    logger.info('Webhook Event: ', event.type);

    switch (event.type) {
      case 'invoice.payment_failed':
        const invoiceFailedData = data as stripe.Invoice;
        const subscriptionDetailsFromFailedInvoice =
          invoiceFailedData.subscription_details?.metadata;
        if (!subscriptionDetailsFromFailedInvoice) {
          logger.warn(
            `Error: Attempted to find organization for invoice ${invoiceFailedData.id} but it does not exist`,
          );
          return {status: 204};
        }
        const orgFromFailedInvoice = await dataService.getOrganization(
          subscriptionDetailsFromFailedInvoice.organization_id,
        );
        if (!orgFromFailedInvoice) {
          logger.warn(
            `Error: Attempted to update organization with ID ${subscriptionDetailsFromFailedInvoice.organization_id} but it does not exist`,
          );
          return {status: 204};
        }
        try {
          await sendPaymentFailed(invoiceFailedData, orgFromFailedInvoice);
        } catch (error) {
          logger.warn(
            `Error sending payment details failed for ${orgFromFailedInvoice.id}`,
          );
        }
        break;
      case 'invoice.paid':
        const invoicePaidData = data as stripe.Invoice;
        const subscriptionDetailsFromInvoice = invoicePaidData.subscription_details?.metadata;

        if (!subscriptionDetailsFromInvoice) {
          logger.warn(
            `Error: Attempted to find organization for invoice ${invoicePaidData.id} but it does not exist`,
          );
          return {status: 204};
        }
        const orgFromInvoice = await dataService.getOrganization(
          subscriptionDetailsFromInvoice.organization_id,
        );
        if (!orgFromInvoice) {
          logger.warn(
            `Error: Attempted to update organization with ID ${subscriptionDetailsFromInvoice.organization_id} but it does not exist`,
          );
          return {status: 204};
        }
        try {
          if (
            invoicePaidData.billing_reason !== 'subscription_create' &&
            invoicePaidData.total !== 0
          ) {
            await sendPaymentComplete(invoicePaidData, orgFromInvoice);
          }
        } catch (error) {
          logger.warn(
            `Error sending payment details failed for ${orgFromInvoice.id}`,
          );
        }
        break;
      case 'customer.subscription.created':
        const subscriptionCreatedData = data as stripe.Subscription;
        const orgFromSubscriptionCreated = await dataService.getOrganization(
          subscriptionCreatedData.metadata.organization_id,
        );
        if (!orgFromSubscriptionCreated) {
          logger.warn(
            `Error: Attempted to update organization with ID ${subscriptionCreatedData.metadata.organization_id} but it does not exist`,
          );
          return {status: 204};
        }
        await dataService.updateOrganization(
          subscriptionCreatedData.metadata.organization_id,
          {
            customFields: {
              ...orgFromSubscriptionCreated.customFields,
              subscription_id: subscriptionCreatedData.id,
              subscription_status: subscriptionCreatedData.status,
            },
          },
        );
        break;
      case 'customer.subscription.trial_will_end':
        const subscriptionWillEndData = data as stripe.Subscription;
        const orgFromSubscriptionWillEnd = await dataService.getOrganization(
          subscriptionWillEndData.metadata.organization_id,
        );
        if (!orgFromSubscriptionWillEnd) {
          logger.warn(
            `Error: Attempted to update organization with ID ${subscriptionWillEndData.metadata.organization_id} but it does not exist`,
          );
          return {status: 204};
        }
        try {
          await sendPaymentDetailsNeeded(
            subscriptionWillEndData,
            orgFromSubscriptionWillEnd,
          );
        } catch (error) {
          logger.warn(
            `Error sending payment details failed for ${subscriptionWillEndData.id}`,
          );
        }
        break;
      case 'customer.subscription.updated': {
        const subscriptionUpdatedData = data as stripe.Subscription;
        const organization = await dataService.getOrganization(
          subscriptionUpdatedData.metadata.organization_id,
        );

        if (!organization) {
          logger.warn(
            `Error: Attempted to update organization with ID ${subscriptionUpdatedData.metadata.organization_id} but it does not exist`,
          );
          return {status: 204};
        }
        const needsPaymentMethodSetup = needsPaymentUpdating(subscriptionUpdatedData);

        await dataService.updateOrganization(
          organization.id,
          {
            customFields: {
              ...organization.customFields,
              needs_payment_method_setup: needsPaymentMethodSetup,
              subscription_status: subscriptionUpdatedData.status,
            },
          },
        );
        break;
      }
      case 'customer.subscription.deleted': {
        const subscriptionDeletedData = data as stripe.Subscription;
        const organization = await dataService.getOrganization(
          subscriptionDeletedData.metadata.organization_id,
        );
        if (!organization) {
          logger.warn(
            `Error: Attempted to update organization with ID ${subscriptionDeletedData.metadata.organization_id} but it does not exist`,
          );
          return {status: 204};
        }
        const needsPaymentMethodSetup = needsPaymentUpdating(subscriptionDeletedData);

        await dataService.updateOrganization(
          organization.id,
          {
            customFields: {
              ...organization.customFields,
              subscription_status: subscriptionDeletedData.status,
              subscription_id: null,
              needs_payment_method_setup: needsPaymentMethodSetup,
            },
          },
        );
        break;
      }
      case 'customer.subscription.paused': {
        const subscriptionStatusData = data as stripe.Subscription;
        const organization = await dataService.getOrganization(
          subscriptionStatusData.metadata.organization_id,
        );
        if (!organization) {
          logger.warn(
            `Error: Attempted to update organization with ID ${subscriptionStatusData.metadata.organization_id} but it does not exist`,
          );
          return {status: 204};
        }
        const needsPaymentMethodSetup = needsPaymentUpdating(subscriptionStatusData);

        await dataService.updateOrganization(
          organization.id,
          {
            customFields: {
              ...organization.customFields,
              subscription_status: subscriptionStatusData.status,
              needs_payment_method_setup: needsPaymentMethodSetup,
            },
          },
        );
        break;
      }
    }
    return {status: 204};
  };
}
