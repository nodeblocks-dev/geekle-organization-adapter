import {defaultAdapter} from '@basaldev/blocks-organization-service';
import * as sdk from '@basaldev/blocks-backend-sdk';
import {CustomFieldsValidator} from '../types';

export const preventUpdatingStatusValidator: CustomFieldsValidator =
  adapter => {
    const validator: sdk.security.Predicate = async (logger, context) => {
      const {params, body} = context;
      const {orgId} = params as {orgId: string};

      const organization =
        await adapter.dataServices.organization.getOrganization(orgId);
      if (!organization) {
        throw new sdk.NBError({
          code: sdk.BaseErrorCode.notFound,
          httpCode: sdk.util.StatusCodes.NOT_FOUND,
          message: 'Organization not found.',
        });
      }

      if (
        organization.auditStatus !==
          defaultAdapter.AUDIT_STATUS_WAITING_FOR_REVIEW &&
        body.auditStatus
      ) {
        throw new sdk.NBError({
          code: sdk.BaseErrorCode.wrongParameter,
          httpCode: sdk.util.StatusCodes.BAD_REQUEST,
          message: 'Audit status cannot be updated.',
        });
      }

      return sdk.util.StatusCodes.OK;
    };

    adapter = sdk.adapter.setValidator(
      adapter,
      'updateOrganization',
      'prevent_updating_status_update',
      validator,
    );
    return adapter;
  };
