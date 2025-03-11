import {defaultAdapter} from '@basaldev/blocks-organization-service';
import * as sdk from '@basaldev/blocks-backend-sdk';
import {mailService} from '../sideEffects';
import {getAdminUserApi, getEnvString} from '../helper';
import {DateTime} from 'luxon';
import {OrganizationResponse} from '../types';
import {newApplicationToAdminsTemplate} from './templates/new-application-to-admins';

export const sendNewApplicationToAdminsHandler =
  (adapter: defaultAdapter.OrganizationDefaultAdapter) =>
  async (
    logger: sdk.Logger,
    context: sdk.adapter.AdapterHandlerContext,
    response: sdk.adapter.AdapterHandlerResponse,
  ) => {
    const organization = response.data as OrganizationResponse;

    const adminUserRestSdk = getAdminUserApi(adapter);

    const results = await adminUserRestSdk.getUsers({
      queryOptions: {
        filter: "typeId eq '100'",
      },
    });

    if (!results) {
      throw new sdk.NBError({
        code: sdk.BaseErrorCode.notFound,
        message: 'There was an error fetching admins.',
      });
    }
    if (results.value.length === 0) {
      return response;
    }
    const subject = newApplicationToAdminsTemplate.subject;
    const html = sdk.util.buildContentFromTemplateString(newApplicationToAdminsTemplate.bodyTemplate,
      {
        companyName: organization.name,
        applicationDate: `${DateTime.fromJSDate(organization.createdAt)
          .setZone('Asia/Tokyo')
          .toFormat('yyyy/M/d HH:mm')} JST`,
        applicationDetailsUrl: `${getEnvString('ADAPTER_CUSTOM_ADMIN_SITE_URL', '')}/applications/${organization.id}`,
      },
    );
    const to = results.value.map(user => user.email);
    const from = getEnvString('ADAPTER_CUSTOM_EMAIL_SENDER', '');
    const mailData = {
      from,
      html,
      subject,
      to: to as unknown as string,
    };
    logger.info(mailData);
    const didSend = await mailService().sendMail(mailData);
    if (!didSend) {
      logger.error({
        message: 'Failed to send email',
        ...mailData,
      });
    }

    return response;
  };

export async function sendNewApplicationToAdmins(
  adapter: defaultAdapter.OrganizationDefaultAdapter,
): Promise<defaultAdapter.OrganizationDefaultAdapter> {
  return sdk.adapter.addHandlerSideEffect(
    adapter,
    'createOrganization',
    sendNewApplicationToAdminsHandler(adapter),
  );
}
