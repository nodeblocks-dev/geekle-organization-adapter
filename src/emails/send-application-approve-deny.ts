import {defaultAdapter} from '@basaldev/blocks-organization-service';
import * as sdk from '@basaldev/blocks-backend-sdk';
import {mailService} from '../sideEffects';
import {getEnvString} from '../helper';
import partial from 'lodash.partial';
import {OrganizationResponse} from '../types';
import {approvedApplicationTemplate} from './templates/approved-application';
import {rejectedApplicationTemplate} from './templates/rejected-application';


export const sendApplicationApproveDenyHandler = async (
  adapter: defaultAdapter.OrganizationDefaultAdapter,
  logger: sdk.Logger,
  context: sdk.adapter.AdapterHandlerContext,
  response: sdk.adapter.AdapterHandlerResponse,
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
    subject = approvedApplicationTemplate.subject;
    templateEmailBody = sdk.util.buildContentFromTemplateString(approvedApplicationTemplate.bodyTemplate, {
      supplySiteUrl: getEnvString('ADAPTER_CUSTOM_SUPPLY_SITE_URL', ''),
    });
  } else {
    subject = rejectedApplicationTemplate.subject;
    templateEmailBody = sdk.util.buildContentFromTemplateString(rejectedApplicationTemplate.bodyTemplate, {});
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
    const fromUserId = await sdk.security.getUserIdFromToken(
      {
        authEncSecret: adapter.authSecrets.authEncSecret,
        authSignSecret: adapter.authSecrets.authSignSecret,
      },
      adapter.opts.authenticate,
      context,
      logger,
    );
    try {
      const invitation = await adapter.dependencies.userAPI.createInvitation({
        email: to,
        fromUserId,
        orgId: organization.id,
        role: 'owner',
      });
      if (!invitation) {
        throw new sdk.NBError({
          code: sdk.BaseErrorCode.internalServerError,
          message: 'Failed to create invitation',
        });
      }
    } catch (error) {
      throw new sdk.NBError({
        code: sdk.BaseErrorCode.internalServerError,
        message: 'Failed to create invitation',
      });
    }
 
   
  }

  return response;
};

export async function sendApplicationApproveDeny(
  adapter: defaultAdapter.OrganizationDefaultAdapter,
): Promise<defaultAdapter.OrganizationDefaultAdapter> {
  return sdk.adapter.addHandlerSideEffect(
    adapter,
    'updateOrganization',
    partial(sendApplicationApproveDenyHandler, adapter),
  );
}
