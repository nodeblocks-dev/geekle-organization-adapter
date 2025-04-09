import * as sdk from '@basaldev/blocks-backend-sdk';
import {createStripeAPI} from '../sideEffects';
import stripe from 'stripe';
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
      // // Try to use the raw buffer first, if available
      // let payload: Buffer = context.raw.buffer;
      
      // // If the buffer is empty but we have a parsed body, we need to handle this differently
      // if (!payload || !Buffer.isBuffer(payload)) {
      //   logger.warn('Raw buffer is empty - webhook signature verification may fail');
      //   logger.info('Attempting to process the event without signature verification');
        
      //   // Instead of trying to reconstruct the raw body (which won't match the signature),
      //   // we'll create the event directly from the parsed body
      //   // Note: This bypasses signature verification, which is not ideal for security
      //   const eventData = context.raw.req.body;
        
      //   // Verify this is a valid Stripe event format
      //   if (eventData && eventData.id && eventData.object) {
      //     logger.info('Valid event format detected, proceeding without signature verification');
      //     context.body = eventData;
      //     return sdk.util.StatusCodes.OK;
      //   } else {
      //     logger.error('Invalid event format in request body');
      //     throw new sdk.NBError({
      //       code: sdk.BaseErrorCode.wrongParameter,
      //       httpCode: sdk.util.StatusCodes.BAD_REQUEST,
      //       message: "Invalid event format in request body",
      //     });
      //   }
      // }

      if (!context?.raw?.req?.body?.id) {
        throw new sdk.NBError({
          code: sdk.BaseErrorCode.wrongParameter,
          httpCode: sdk.util.StatusCodes.BAD_REQUEST,
          message: "Invalid event format in request body",
        });
      }

      const payload = await stripeSDK.events.retrieve(context.raw.req.body.id);
      // Set the constructed event as the body for downstream handlers
      context.body = payload as stripe.Event;
      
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
