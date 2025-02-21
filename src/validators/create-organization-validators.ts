import {
  util,
  BaseErrorCode,
  NBError,
  adapter as adapterSdk,
} from '@basaldev/blocks-backend-sdk';
import {defaultAdapter} from '@basaldev/blocks-organization-service';

export const setCreateOrganizationValidators = (
  adapter: defaultAdapter.OrganizationDefaultAdapter,
) => {
  adapter = adapterSdk.removeValidator(
    adapter,
    'createOrganization',
    'authentication',
  );
  adapter = adapterSdk.removeValidator(
    adapter,
    'createOrganization',
    'authorization',
  );
  adapter = adapterSdk.removeValidator(
    adapter,
    'createOrganization',
    'validateUserTypeCanCreateOrganization',
  );
  adapter = adapterSdk.removeValidator(
    adapter,
    'createOrganization',
    'validateUserCanSetParentId',
  );
  adapter = adapterSdk.setValidator(
    adapter,
    'createOrganization',
    'correctType',
    async (logger, context) => {
      if (context.body?.typeId !== '100') {
        throw new NBError({
          code: BaseErrorCode.wrongParameter,
          message: 'Invalid organization type ID: Must be 100',
        });
      }

      return util.StatusCodes.OK;
    },
  );

  return adapter;
};
