import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {
  type Logger,
  adapter as adapterSDK,
  util,
} from '@basaldev/blocks-backend-sdk';
import {mailService} from '../sideEffects';
import {getEnvString} from '../helper';
import {OrganizationResponse} from '../types';

export const sendApplicationConfirmationEmailToUserHandler: util.HandlerSideEffect<
  null
> = async (
  logger: Logger,
  context: adapterSDK.AdapterHandlerContext,
  response: adapterSDK.AdapterHandlerResponse,
) => {
  const organization = response.data as OrganizationResponse;

  const html = util.buildContentFromTemplateFile(
    'src/emails/templates/new-application.html',
    {},
  );
  const subject = '[Geekle] 利用申請を受け付けました';
  const to =
    organization.customFields.application_user_info.contact_email_address;
  const from = getEnvString('ADAPTER_CUSTOM_EMAIL_SENDER', '');
  const didSend = await mailService().sendMail({
    from,
    html,
    subject,
    to,
  });
  if (!didSend) {
    logger.error({
      message: 'Failed to send email',
      from,
      html,
      subject,
      to,
    });
  }

  return response;
};

export async function sendApplicationConfirmationEmailToUser(
  adapter: defaultAdapter.OrganizationDefaultAdapter,
): Promise<defaultAdapter.OrganizationDefaultAdapter> {
  return adapterSDK.addHandlerSideEffect(
    adapter,
    'createOrganization',
    sendApplicationConfirmationEmailToUserHandler,
  );
}
