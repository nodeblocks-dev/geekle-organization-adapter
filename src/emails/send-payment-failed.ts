import {util} from '@basaldev/blocks-backend-sdk';
import {mailService} from '../sideEffects';
import {getEnvString} from '../helper';
import {defaultAdapter} from '@basaldev/blocks-organization-service';
import Stripe from 'stripe';
import {ApplicationUserInfoCustomFields} from '../types';

export const sendPaymentFailed = async (
  invoice: Stripe.Invoice,
  organization: defaultAdapter.Organization,
) => {
  const applicationUserInfo = organization.customFields
    ?.application_user_info as ApplicationUserInfoCustomFields;
  const to = applicationUserInfo.contact_email_address;
  const from = getEnvString('ADAPTER_CUSTOM_EMAIL_SENDER', '');

  const templateEmailBody = util.buildContentFromTemplateFile(
    'src/emails/templates/payment-failed.html',
    {
      paymentLink: getEnvString('ADAPTER_CUSTOM_CUSTOMER_PORTAL_URL', ''),
    },
  );
  const subject = `[Geekle] ${invoice.id}の支払いに失敗しました`;

  return mailService().sendMail({
    from,
    html: templateEmailBody,
    subject,
    to,
  });
};
