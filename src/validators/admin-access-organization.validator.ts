import {
  adapter as adapterSdk,
  BaseErrorCode,
  security,
  util,
  NBError,
} from '@basaldev/blocks-backend-sdk';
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
  adapter = adapterSdk.setValidator(
    adapter,
    'getOrganization',
    'authorization',
    security.some(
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
          return util.StatusCodes.OK;
        }

        throw new NBError({
          code: BaseErrorCode.noPermission,
          message: 'Not allowed to access this organization',
        });
      },
    ),
  );

  adapter = adapterSdk.setValidator(
    adapter,
    'listOrganizations',
    'authorization',
    security.some(
      adapter.dependencies.userAPI.createIsAdminUserValidator(
        adapter.authSecrets,
      ),
    ),
  );

  adapter = adapterSdk.setValidator(
    adapter,
    'updateOrganization',
    'authorization',
    security.some(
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
  adapter = adapterSdk.setValidator(
    adapter,
    'updateOrganization',
    'validateUserCanUpdateField',
    security.some(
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
