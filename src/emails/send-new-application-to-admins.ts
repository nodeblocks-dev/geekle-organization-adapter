import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {
  type Logger,
  adapter as adapterSDK,
  util,
  NBError,
  BaseErrorCode,
} from '@basaldev/blocks-backend-sdk';
import {mailService} from '../sideEffects';
import {getEnvString} from '../helper';
import {DateTime} from 'luxon';
import {OrganizationResponse} from '../types';
import path from 'path';

const newApplicationEmailTemplate = path.join(__dirname, 'templates', 'new-application-to-admins.html');

export const sendNewApplicationToAdminsHandler =
  (adapter: defaultAdapter.OrganizationDefaultAdapter) =>
  async (
    logger: Logger,
    context: adapterSDK.AdapterHandlerContext,
    response: adapterSDK.AdapterHandlerResponse,
  ) => {
    const organization = response.data as OrganizationResponse;
    const results = await adapter.dependencies.userAPI.getUsers({
      queryOptions: {
        filter: "typeId eq '100'",
      },
    });

    if (!results) {
      throw new NBError({
        code: BaseErrorCode.notFound,
        message: 'There was an error fetching admins.',
      });
    }
    if (results.value.length === 0) {
      return response;
    }

    const html = util.buildContentFromTemplateFile(newApplicationEmailTemplate,
      {
        companyName: organization.name,
        applicationDate: `${DateTime.fromJSDate(organization.createdAt)
          .setZone('Asia/Tokyo')
          .toFormat('yyyy/M/d HH:mm')} JST`,
        //TODO: remove hardcoded url
        applicationDetailsUrl: `https://dev.geekle-admin.nodeblocks.dev/applications/${organization.id}`,
      },
    );
    const subject = '[Geekle] 利用申請を受領しました';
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
  return adapterSDK.addHandlerSideEffect(
    adapter,
    'createOrganization',
    sendNewApplicationToAdminsHandler(adapter),
  );
}
