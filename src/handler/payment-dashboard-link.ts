import * as sdk from '@basaldev/blocks-backend-sdk';
import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {createStripeAPI} from '../sideEffects';

/**
 * generate a session link to the Stripe billing portal
 * - get the organization data
 * - get the organization payment_customer_id
 * - create a session link to the Stripe billing portal
 * @param adapter
 * @param returnURL
 */
export function createPaymentDashboardLink(
  adapter: defaultAdapter.OrganizationDefaultAdapter,
  returnURL: string,
) {
  return async (logger: sdk.Logger, context: sdk.adapter.AdapterHandlerContext) => {
    const stripeAPI = createStripeAPI();
    const body = context.body;
    const dataService = adapter.dataServices.organization;

    let result: {
      //The URL to redirect your customer to in order to access the portal.
      url: string;
      //The URL to redirect your customer to after they are done managing their billing account.
      returnURL: string;
      //The time at which the session was created.
      createdAt: number;
    };
    let org: defaultAdapter.OrganizationEntity;
    const errorResponse = {
      code: sdk.BaseErrorCode.internalServerError,
      httpCode: sdk.util.StatusCodes.INTERNAL_SERVER_ERROR,
      message: 'Error: failed to generate a dashboard link',
    };

    try {
      const data = await dataService.listPaginatedOrganizationsForUser(
        body.userId,
        [],
        {
          pagination: {
            limit: 1,
            type: 'no-pagination',
          },
        },
      );
      if (!data.result[0]) {
        throw new sdk.NBError(errorResponse);
      }
      org = data.result[0];
    } catch (error) {
      logger.error('Error: getting organization data', error);
      throw new sdk.NBError(errorResponse);
    }

    if (typeof org?.customFields?.payment_customer_id !== 'string') {
      logger.error('Error: getting organization payment_customer_id');
      throw new sdk.NBError(errorResponse);
    }

    try {
      const customerId: string = org.customFields.payment_customer_id;
      const portalSession = await stripeAPI.billingPortal.sessions.create({
        customer: customerId,
        return_url: returnURL,
      });
      if (typeof portalSession.return_url !== 'string') {
        logger.error('Error: creating getting return_url');
        throw new sdk.NBError(errorResponse);
      }
      result = {
        url: portalSession.url,
        returnURL: portalSession.return_url,
        createdAt: portalSession.created,
      };
    } catch (error) {
      logger.error('Error: creating a dashboard link', error);
      throw new sdk.NBError(errorResponse);
    }

    return {
      status: 200,
      data: result,
    };
  };
}
