import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {sendNewApplicationToAdmins} from '../emails/send-new-application-to-admins';
import {sendApplicationConfirmationEmailToUser} from '../emails/send-application-confirmation';
import {setApplicationApprovalDate} from './set-application-approval-date';
import {sendApplicationApproveDeny} from '../emails/send-application-approve-deny';
import {createPaymentCustomer} from './new-payment-customer';
import {setSubscriptionData} from './new-subscription-created';
import {getEnvString} from '../helper';
import {external} from '@basaldev/blocks-backend-sdk';
import Stripe from 'stripe';

export function mailService() {
  return new external.mail.SendGridMailService(
    getEnvString('ADAPTER_CUSTOM_SENDGRID_API_KEY', ''),
  );
}

export function createStripeAPI() {
  return new Stripe(getEnvString('ADAPTER_CUSTOM_STRIPE_API_KEY', ''));
}

export async function setSideEffectHandlers(
  adapter: defaultAdapter.OrganizationDefaultAdapter,
) {
  for (const sideEffectHandler of [
    sendNewApplicationToAdmins,
    sendApplicationConfirmationEmailToUser,
    sendApplicationApproveDeny,
    setApplicationApprovalDate,
    createPaymentCustomer,
    setSubscriptionData,
  ]) {
    adapter = await sideEffectHandler(adapter);
  }
  return adapter;
}
