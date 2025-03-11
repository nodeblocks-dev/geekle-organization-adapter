import * as sdk from '@basaldev/blocks-backend-sdk';
import {createStripeAPI} from '../sideEffects';

/**
 * Predicate factory for generating security predicate
 * @returns {Predicate} - predicate function that return 200 if the webhook body has not be changed
 */
export function createIsWebHookAuthenticateValidator(webhookSecret: string) {
  const stripeSDK = createStripeAPI();
  return async (logger: sdk.Logger, context: sdk.adapter.AdapterHandlerContext) => {
    // Check if the signature is present in the headers
    const signature = context?.raw?.req?.headers['stripe-signature'] || '';

    if (!signature || typeof signature !== 'string') {
      logger.warn('Error: stripe-signature is missing from headers');
      throw new sdk.NBError({
        code: sdk.BaseErrorCode.wrongParameter,
        httpCode: sdk.util.StatusCodes.UNAUTHORIZED,
        message: "Error: stripe-signature doesn't exist in headers",
      });
    }
    try {
      if (!context?.raw?.req || !context.raw.req.body) {
        logger.warn('Error: Request body is missing');
        throw new sdk.NBError({
          code: sdk.BaseErrorCode.wrongParameter,
          httpCode: sdk.util.StatusCodes.BAD_REQUEST,
          message: 'Error: Request body is missing',
        });
      }
      
      const payload = context.raw.req.body;
      const rawBody = typeof payload === 'string' ? payload : JSON.stringify(payload);
      
      const event = stripeSDK.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret
      );
      
      // Set the constructed event as the body for downstream handlers
      context.body = event;
      
      return sdk.util.StatusCodes.OK;
    } catch (err) {
      logger.warn("Error: the body doesn't match the verified payload");
      throw new sdk.NBError({
        code: sdk.BaseErrorCode.wrongParameter,
        httpCode: sdk.util.StatusCodes.UNAUTHORIZED,
        message: "Error: the body doesn't match the verified payload",
      });
    }
  };
}
