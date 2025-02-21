import {
  NBError,
  util,
  BaseErrorCode,
  type Logger,
} from '@basaldev/blocks-backend-sdk';
import {AdapterHandlerContext} from '@basaldev/blocks-backend-sdk/dist/adapter';
import {createStripeAPI} from '../sideEffects';

/**
 * Predicate factory for generating security predicate
 * @returns {Predicate} - predicate function that return 200 if the webhook body has not be changed
 */
export function createIsWebHookAuthenticateValidator(webhookSecret: string) {
  const stripeSDK = createStripeAPI();
  return async (logger: Logger, context: AdapterHandlerContext) => {
    // Check if the signature is present in the headers
    const signature = context?.raw?.req?.headers['stripe-signature'] || '';

    if (!signature || typeof signature !== 'string') {
      logger.warn('Error: stripe-signature is missing from headers');
      throw new NBError({
        code: BaseErrorCode.wrongParameter,
        httpCode: util.StatusCodes.UNAUTHORIZED,
        message: "Error: stripe-signature doesn't exist in headers",
      });
    }
    try {
      const reqWithBuffer = context?.raw?.req as unknown as {buffer: Buffer};
      await stripeSDK.webhooks.constructEvent(
        reqWithBuffer.buffer,
        signature,
        webhookSecret,
      );
      return util.StatusCodes.OK;
    } catch (err) {
      logger.warn("Error: the body doesn't match the verified payload");
      throw new NBError({
        code: BaseErrorCode.wrongParameter,
        httpCode: util.StatusCodes.UNAUTHORIZED,
        message: "Error: the body doesn't match the verified payload",
      });
    }
  };
}
