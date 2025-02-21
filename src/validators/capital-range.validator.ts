import {
  adapter as adapterSdk,
  NBError,
  util,
  security,
  BaseErrorCode,
} from '@basaldev/blocks-backend-sdk';
import {CustomFieldsValidator} from '../types';

export const capitalRangeValidator: CustomFieldsValidator = adapter => {
  const validator: security.Predicate = async (logger, context) => {
    const {capital_range} = context.body.customFields ?? {};
    const capitalRangeValues = [
      'lt1000000',
      '1000000-3000000',
      '3000000-5000000',
      '5000000-10000000',
      'gt10000000',
    ];

    if (!capital_range || capitalRangeValues.includes(capital_range)) {
      return util.StatusCodes.OK;
    }
    throw new NBError({
      code: BaseErrorCode.wrongParameter,
      httpCode: util.StatusCodes.BAD_REQUEST,
      message: `capital_range ${capital_range} is in the wrong format.`,
    });
  };
  adapter = adapterSdk.setValidator(
    adapter,
    'createOrganization',
    'valid_capital_range_create',
    validator,
  );
  adapter = adapterSdk.setValidator(
    adapter,
    'updateOrganization',
    'valid_capital_range_update',
    validator,
  );
  return adapter;
};
