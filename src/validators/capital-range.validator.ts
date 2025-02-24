import * as sdk from '@basaldev/blocks-backend-sdk';
import {CustomFieldsValidator} from '../types';

export const capitalRangeValidator: CustomFieldsValidator = adapter => {
  const validator: sdk.security.Predicate = async (logger, context) => {
    const {capital_range} = context.body.customFields ?? {};
    const capitalRangeValues = [
      'lt1000000',
      '1000000-3000000',
      '3000000-5000000',
      '5000000-10000000',
      'gt10000000',
    ];

    if (!capital_range || capitalRangeValues.includes(capital_range)) {
      return sdk.util.StatusCodes.OK;
    }
    throw new sdk.NBError({
      code: sdk.BaseErrorCode.wrongParameter,
      httpCode: sdk.util.StatusCodes.BAD_REQUEST,
      message: `capital_range ${capital_range} is in the wrong format.`,
    });
  };
  adapter = sdk.adapter.setValidator(
    adapter,
    'createOrganization',
    'valid_capital_range_create',
    validator,
  );
  adapter = sdk.adapter.setValidator(
    adapter,
    'updateOrganization',
    'valid_capital_range_update',
    validator,
  );
  return adapter;
};
