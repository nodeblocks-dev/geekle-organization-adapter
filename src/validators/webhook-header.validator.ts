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
    const signature = context?.raw.req.headers['stripe-signature'] || '';

    if (!signature || typeof signature !== 'string') {
      logger.warn('Error: stripe-signature is missing from headers');
      throw new sdk.NBError({
        code: sdk.BaseErrorCode.wrongParameter,
        httpCode: sdk.util.StatusCodes.UNAUTHORIZED,
        message: "Error: stripe-signature doesn't exist in headers",
      });
    }
    try {

      logger.error({
        contextRAW: context.raw.req.body,
      })

      logger.warn({
        contextBUFFER: context.raw.buffer,
      })

      logger.info({
        contextBUFFER: context,
      })

      let payload: string | Buffer = context.raw.buffer || context.raw.req.body;
      
      const event = stripeSDK.webhooks.constructEvent(
        payload,
        signature,
        webhookSecret
      );
      // Set the constructed event as the body for downstream handlers
      context.body = event;
      
      return sdk.util.StatusCodes.OK;
    } catch (err) {
      logger.warn("Error: the body doesn't match the verified payload", err);
      throw new sdk.NBError({
        code: sdk.BaseErrorCode.wrongParameter,
        httpCode: sdk.util.StatusCodes.UNAUTHORIZED,
        message: "Error: the body doesn't match the verified payload",
      });
    }
  };
}
