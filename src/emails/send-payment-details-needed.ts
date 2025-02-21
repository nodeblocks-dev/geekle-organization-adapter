import {util} from '@basaldev/blocks-backend-sdk';
import {mailService} from '../sideEffects';
import {getEnvString} from '../helper';
import Stripe from 'stripe';
import {DateTime} from 'luxon';
import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {ApplicationUserInfoCustomFields} from '../types';

export const sendPaymentDetailsNeeded = async (
  subscription: Stripe.Subscription,
  organization: defaultAdapter.Organization,
) => {
  const applicationUserInfo = organization.customFields
    ?.application_user_info as ApplicationUserInfoCustomFields;
  const to = applicationUserInfo.contact_email_address;
  const from = getEnvString('ADAPTER_CUSTOM_EMAIL_SENDER', '');

  const trialEndDate =
    subscription.trial_end ?? subscription.current_period_end;
  const templateEmailBody = util.buildContentFromTemplateFile(
    'src/emails/templates/payment-details-needed.html',
    {
      subscriptionStartDate: `${DateTime.fromJSDate(
        new Date(trialEndDate * 1000),
      )
        .setZone('Asia/Tokyo')
        .toFormat('yyyy/M/d HH:mm')} JST`,
      paymentLink: getEnvString('ADAPTER_CUSTOM_CUSTOMER_PORTAL_URL', ''),
    },
  );
  const subject = '[Geekle] クレジットカードの登録が必要です';

  return mailService().sendMail({
    from,
    html: templateEmailBody,
    subject,
    to,
  });
};
