import {util} from '@basaldev/blocks-backend-sdk';
import {mailService} from '../sideEffects';
import {getEnvString} from '../helper';
import Stripe from 'stripe';
import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {ApplicationUserInfoCustomFields} from '../types';
import {paymentCompleteTemplate} from './templates/payment-complete'; 

export const sendPaymentComplete = async (
  invoice: Stripe.Invoice,
  organization: defaultAdapter.Organization,
) => {
  const applicationUserInfo = organization.customFields
    ?.application_user_info as ApplicationUserInfoCustomFields;
  const to = applicationUserInfo.contact_email_address;
  const from = getEnvString('ADAPTER_CUSTOM_EMAIL_SENDER', '');

  const date = formatDateWithKangi(new Date(invoice.created * 1000).toISOString());

  const subject = paymentCompleteTemplate.subject(date);

  const templateEmailBody = util.buildContentFromTemplateString(
    paymentCompleteTemplate.bodyTemplate,
    {
      invoiceLink: invoice.hosted_invoice_url,
    },
  );

  return mailService().sendMail({
    from,
    html: templateEmailBody,
    subject,
    to,
  });
};


const formatDateWithKangi = (dateString?: string): string => {
  if (!dateString) return '-';

  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}年${month}月`;
};
