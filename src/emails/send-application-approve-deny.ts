import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {
  type Logger,
  adapter as adapterSDK,
  util,
  security,
  NBError,
  BaseErrorCode,
} from '@basaldev/blocks-backend-sdk';
import {mailService} from '../sideEffects';
import {getEnvString} from '../helper';
import partial from 'lodash.partial';
import {OrganizationResponse} from '../types';
import path from 'path';

const approvedEmailTemplate = path.join(__dirname, 'templates', 'approved-application.html');
const rejectedEmailTemplate = path.join(__dirname, 'templates', 'rejected-application.html');

export const sendApplicationApproveDenyHandler = async (
  adapter: defaultAdapter.OrganizationDefaultAdapter,
  logger: Logger,
  context: adapterSDK.AdapterHandlerContext,
  response: adapterSDK.AdapterHandlerResponse,
) => {
  let templateEmailBody = '';
  let subject = '';
  const organization = response.data as OrganizationResponse;
  const to =
    organization.customFields.application_user_info.contact_email_address;
  const from = getEnvString('ADAPTER_CUSTOM_EMAIL_SENDER', '');

  if (
    !context.body.auditStatus ||
    (context.body.auditStatus !== defaultAdapter.AUDIT_STATUS_REJECTED &&
      context.body.auditStatus !== defaultAdapter.AUDIT_STATUS_APPROVED)
  ) {
    return response;
  }

  const wasApproved =
    context.body.auditStatus === defaultAdapter.AUDIT_STATUS_APPROVED;

  if (wasApproved) {
    subject = '[Geekle] 利用申請が承認されました';
     //TODO: remove hardcoded url
    templateEmailBody = util.buildContentFromTemplateFile(approvedEmailTemplate, {});
  } else {
    subject = '[Geekle] 利用申請が却下されました';
    templateEmailBody = util.buildContentFromTemplateFile(rejectedEmailTemplate, {});
  }

  const didSend = await mailService().sendMail({
    from,
    html: templateEmailBody,
    subject,
    to,
  });
  if (!didSend) {
    logger.error({
      message: 'Failed to send email',
      from,
      html: templateEmailBody,
      subject,
      to,
    });
  }

  if (wasApproved) {
    const fromUserId = await security.getUserIdFromToken(
      {
        authEncSecret: adapter.authSecrets.authEncSecret,
        authSignSecret: adapter.authSecrets.authSignSecret,
      },
      adapter.opts.authenticate,
      context,
      logger,
    );
    const invitation = await adapter.dependencies.userAPI.createInvitation({
      email: to,
      fromUserId,
      orgId: organization.id,
      role: 'owner',
    });
    if (!invitation) {
      throw new NBError({
        code: BaseErrorCode.internalServerError,
        message: 'Failed to create invitation',
      });
    }
  }

  return response;
};

export async function sendApplicationApproveDeny(
  adapter: defaultAdapter.OrganizationDefaultAdapter,
): Promise<defaultAdapter.OrganizationDefaultAdapter> {
  return adapterSDK.addHandlerSideEffect(
    adapter,
    'updateOrganization',
    partial(sendApplicationApproveDenyHandler, adapter),
  );
}
