import {util} from '@basaldev/blocks-backend-sdk';
import {mailService} from '../sideEffects';
import {getEnvString} from '../helper';
import Stripe from 'stripe';
import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {ApplicationUserInfoCustomFields} from '../types';

export const sendPaymentComplete = async (
  invoice: Stripe.Invoice,
  organization: defaultAdapter.Organization,
) => {
  const applicationUserInfo = organization.customFields
    ?.application_user_info as ApplicationUserInfoCustomFields;
  const to = applicationUserInfo.contact_email_address;
  const from = getEnvString('ADAPTER_CUSTOM_EMAIL_SENDER', '');

  const templateEmailBody = util.buildContentFromTemplateFile(
    'src/emails/templates/payment-complete.html',
    {
      invoiceLink: invoice.hosted_invoice_url,
    },
  );
  const subject = `[Geekle] ${invoice.id} の支払いが完了しました`;

  return mailService().sendMail({
    from,
    html: templateEmailBody,
    subject,
    to,
  });
};
