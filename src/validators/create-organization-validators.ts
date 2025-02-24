import * as sdk from '@basaldev/blocks-backend-sdk';
import {defaultAdapter} from '@basaldev/blocks-organization-service';

export const setCreateOrganizationValidators = (
  adapter: defaultAdapter.OrganizationDefaultAdapter,
) => {
  adapter = sdk.adapter.removeValidator(
    adapter,
    'createOrganization',
    'authentication',
  );
  adapter = sdk.adapter.removeValidator(
    adapter,
    'createOrganization',
    'authorization',
  );
  adapter = sdk.adapter.removeValidator(
    adapter,
    'createOrganization',
    'validateUserTypeCanCreateOrganization',
  );
  adapter = sdk.adapter.removeValidator(
    adapter,
    'createOrganization',
    'validateUserCanSetParentId',
  );
  adapter = sdk.adapter.setValidator(
    adapter,
    'createOrganization',
    'correctType',
    async (logger, context) => {
      if (context.body?.typeId !== '100') {
        throw new sdk.NBError({
          code: sdk.BaseErrorCode.wrongParameter,
          message: 'Invalid organization type ID: Must be 100',
        });
      }

      return sdk.util.StatusCodes.OK;
    },
  );

  return adapter;
};
