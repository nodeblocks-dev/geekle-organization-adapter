/* eslint-disable no-case-declarations */
import {type Logger} from '@basaldev/blocks-backend-sdk';
import {AdapterHandlerContext} from '@basaldev/blocks-backend-sdk/dist/adapter';
import {defaultAdapter} from '@basaldev/blocks-organization-service';
import stripe from 'stripe';
import {sendPaymentComplete} from '../emails/send-payment-complete';
import {sendPaymentDetailsNeeded} from '../emails/send-payment-details-needed';
import {sendPaymentFailed} from '../emails/send-payment-failed';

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
      case 'customer.subscription.updated':
        const subscriptionUpdatedData = data as stripe.Subscription;
        const orgFromSubscriptionUpdated = await dataService.getOrganization(
          subscriptionUpdatedData.metadata.organization_id,
        );

        logger.info('orgFromSubscriptionUpdated', orgFromSubscriptionUpdated);

        if (!orgFromSubscriptionUpdated) {
          logger.warn(
            `Error: Attempted to update organization with ID ${subscriptionUpdatedData.metadata.organization_id} but it does not exist`,
          );
          return {status: 204};
        }
        const needsPaymentUpdating = !['active', 'trialing'].includes(
          subscriptionUpdatedData.status,
        );
        logger.info('needsPaymentUpdating', needsPaymentUpdating);

        const updatedOrg = await dataService.updateOrganization(
          orgFromSubscriptionUpdated.id,
          {
            customFields: {
              ...orgFromSubscriptionUpdated.customFields,
              needs_payment_method_setup: needsPaymentUpdating,
              subscription_status: subscriptionUpdatedData.status,
            },
          },
        );
        logger.info('updatedOrg', updatedOrg);
        break;
      case 'customer.subscription.deleted':
        const subscriptionDeletedData = data as stripe.Subscription;
        const orgFromSubscriptionDeleted = await dataService.getOrganization(
          subscriptionDeletedData.metadata.organization_id,
        );
        if (!orgFromSubscriptionDeleted) {
          logger.warn(
            `Error: Attempted to update organization with ID ${subscriptionDeletedData.metadata.organization_id} but it does not exist`,
          );
          return {status: 204};
        }
        await dataService.updateOrganization(
          orgFromSubscriptionDeleted.id,
          {
            customFields: {
              ...orgFromSubscriptionDeleted.customFields,
              subscription_status: subscriptionDeletedData.status,
              subscription_id: null,
            },
          },
        );
        break;
      case 'customer.subscription.paused':
        const subscriptionStatusData = data as stripe.Subscription;
        const orgFromSubscriptionStatus = await dataService.getOrganization(
          subscriptionStatusData.metadata.organization_id,
        );
        if (!orgFromSubscriptionStatus) {
          logger.warn(
            `Error: Attempted to update organization with ID ${subscriptionStatusData.metadata.organization_id} but it does not exist`,
          );
          return {status: 204};
        }
        await dataService.updateOrganization(
          orgFromSubscriptionStatus.id,
          {
            customFields: {
              ...orgFromSubscriptionStatus.customFields,
              subscription_status: subscriptionStatusData.status,
            },
          },
        );
        break;
    }
    return {status: 204};
  };
}
