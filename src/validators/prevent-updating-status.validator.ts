import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {
  adapter as adapterSdk,
  NBError,
  util,
  security,
  BaseErrorCode,
} from '@basaldev/blocks-backend-sdk';
import {CustomFieldsValidator} from '../types';

export const preventUpdatingStatusValidator: CustomFieldsValidator =
  adapter => {
    const validator: security.Predicate = async (logger, context) => {
      const {params, body} = context;
      const {orgId} = params as {orgId: string};

      const organization =
        await adapter.dataServices.organization.getOrganization(orgId);
      if (!organization) {
        throw new NBError({
          code: BaseErrorCode.notFound,
          httpCode: util.StatusCodes.NOT_FOUND,
          message: 'Organization not found.',
        });
      }

      if (
        organization.auditStatus !==
          defaultAdapter.AUDIT_STATUS_WAITING_FOR_REVIEW &&
        body.auditStatus
      ) {
        throw new NBError({
          code: BaseErrorCode.wrongParameter,
          httpCode: util.StatusCodes.BAD_REQUEST,
          message: 'Audit status cannot be updated.',
        });
      }

      return util.StatusCodes.OK;
    };

    adapter = adapterSdk.setValidator(
      adapter,
      'updateOrganization',
      'prevent_updating_status_update',
      validator,
    );
    return adapter;
  };
