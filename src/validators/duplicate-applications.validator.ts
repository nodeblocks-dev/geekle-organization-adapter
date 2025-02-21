import {
  adapter as adapterSdk,
  NBError,
  util,
  security,
  BaseErrorCode,
} from '@basaldev/blocks-backend-sdk';
import {CustomFieldsValidator} from '../types';

export const duplicateApplicationsValidator: CustomFieldsValidator =
  adapter => {
    const validator: security.Predicate = async (logger, context) => {
      const {application_user_info} = context.body.customFields ?? {};
      if (!application_user_info) {
        return util.StatusCodes.OK;
      }

      const applications =
        await adapter.dataServices.organization.findOrganizations({
          'customFields.application_user_info.contact_email_address': `${application_user_info.contact_email_address}`,
        });
      if (applications.length > 0) {
        throw new NBError({
          code: BaseErrorCode.wrongParameter,
          httpCode: util.StatusCodes.BAD_REQUEST,
          message: `An application already exists for ${application_user_info.contact_email_address}.`,
        });
      }

      const users = await adapter.dependencies.userAPI.getUsers({
        queryOptions: {
          filter: `email eq '${application_user_info.contact_email_address}'`,
        },
      });
      if (users.value.length > 0) {
        throw new NBError({
          code: BaseErrorCode.notFound,
          httpCode: util.StatusCodes.BAD_REQUEST,
          message: `User with email ${application_user_info.contact_email_address} already exists.`,
        });
      }

      return util.StatusCodes.OK;
    };

    adapter = adapterSdk.setValidator(
      adapter,
      'createOrganization',
      'duplicate_applications_create',
      validator,
    );
    adapter = adapterSdk.setValidator(
      adapter,
      'updateOrganization',
      'duplicate_applications_update',
      validator,
    );
    return adapter;
  };
