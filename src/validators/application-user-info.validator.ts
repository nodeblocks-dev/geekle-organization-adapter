import {
  adapter as adapterSdk,
  NBError,
  util,
  security,
  BaseErrorCode,
} from '@basaldev/blocks-backend-sdk';
import {CustomFieldsValidator} from '../types';

export const applicationRequiredFieldsValidator: CustomFieldsValidator =
  adapter => {
    const validator: security.Predicate = async (logger, context) => {
      const {application_user_info} = context.body.customFields;

      const requiredFields = [
        'contact_name',
        'contact_email_address',
        'contact_phone_number',
        'agree_to_terms_of_use',
      ];

      for (const field of requiredFields) {
        if (!application_user_info[field]) {
          throw new NBError({
            code: BaseErrorCode.wrongParameter,
            httpCode: util.StatusCodes.BAD_REQUEST,
            message: `${field} is missing from application_user_info.`,
          });
        }
      }

      return util.StatusCodes.OK;
    };
    adapter = adapterSdk.setValidator(
      adapter,
      'createOrganization',
      'application_required_fields_create',
      validator,
    );
    return adapter;
  };
