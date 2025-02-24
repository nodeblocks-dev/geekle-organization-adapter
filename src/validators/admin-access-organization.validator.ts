import * as sdk from '@basaldev/blocks-backend-sdk';
import {defaultAdapter} from '@basaldev/blocks-organization-service';
import partial from 'lodash.partial';

/**
 * Customizes the organization adapter so that the admins from the separate
 * admin user service are allowed to:
 *  - get organizations
 *  - list organizations
 *  - update the status + audit status fields on organizations
 */
export const setAdminOrganizationValidators = (
  adapter: defaultAdapter.OrganizationDefaultAdapter,
) => {
  adapter = sdk.adapter.setValidator(
    adapter,
    'getOrganization',
    'authorization',
    sdk.security.some(
      adapter.dependencies.userAPI.createIsAdminUserValidator(
        adapter.authSecrets,
      ),
      partial(
        defaultAdapter.doesUserBelongToOrganization,
        adapter.authSecrets,
        adapter.opts.authenticate,
        adapter.dataServices.orgUser,
        {
          name: 'orgId',
          type: 'params',
        },
      ),
      async (logger, context) => {
        const organization =
          await adapter.dataServices.organization.getOrganization(
            context.params?.orgId ?? '',
          );

        if (organization?.status === 'normal') {
          return sdk.util.StatusCodes.OK;
        }

        throw new sdk.NBError({
          code: sdk.BaseErrorCode.noPermission,
          message: 'Not allowed to access this organization',
        });
      },
    ),
  );

  adapter = sdk.adapter.setValidator(
    adapter,
    'listOrganizations',
    'authorization',
    sdk.security.some(
      adapter.dependencies.userAPI.createIsAdminUserValidator(
        adapter.authSecrets,
      ),
    ),
  );

  adapter = sdk.adapter.setValidator(
    adapter,
    'updateOrganization',
    'authorization',
    sdk.security.some(
      adapter.dependencies.userAPI.createIsAdminUserValidator(
        adapter.authSecrets,
      ),
      partial(
        defaultAdapter.isOrganizationOwner,
        adapter.authSecrets,
        adapter.opts.authenticate,
        adapter.dataServices.orgUser.isOrganizationOwner.bind(
          adapter.dataServices.orgUser,
        ),
      ),
    ),
  );
  adapter = sdk.adapter.setValidator(
    adapter,
    'updateOrganization',
    'validateUserCanUpdateField',
    sdk.security.some(
      partial(
        defaultAdapter.validateUserAllowsField,
        adapter.authSecrets,
        adapter.opts.authenticate,
        adapter.dependencies.userAPI,
        [
          'status',
          'auditStatus',
          'name',
          'addressLine1',
          'addressLine2',
          'addressLine3',
          'parentId',
          'postalCode',
        ],
      ),
      partial(
        defaultAdapter.validateUserAllowsField,
        adapter.authSecrets,
        adapter.opts.authenticate,
        adapter.dependencies.userAPI,
        ['status', 'auditStatus'],
      ),
    ),
  );

  return adapter;
};
