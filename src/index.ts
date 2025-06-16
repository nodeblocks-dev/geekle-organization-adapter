import * as sdk from '@basaldev/blocks-backend-sdk';
import {
  ServiceOpts,
  defaultAdapter,
  OrganizationAppConfig,
  createNodeblocksOrganizationApp,
} from '@basaldev/blocks-organization-service';
import {removeValidators, setCustomFieldValidators} from './validators';
import {setAdminOrganizationValidators} from './validators/admin-access-organization.validator';
import {setSideEffectHandlers} from './sideEffects';
import {getEnvString} from './helper';
import {createIsWebHookAuthenticateValidator} from './validators/webhook-header.validator';
import {createWebhookHandler} from './handler/payment-webhook';
import {createPaymentDashboardLink} from './handler/payment-dashboard-link';

export function beforeCreateAdapter(
  currentOptions: defaultAdapter.OrganizationDefaultAdapterOptions,
  currentDependencies: defaultAdapter.CreateOrganizationDefaultAdapterDependencies,
): [
  defaultAdapter.OrganizationDefaultAdapterOptions,
  defaultAdapter.CreateOrganizationDefaultAdapterDependencies,
] {
  const updatedOptions: defaultAdapter.OrganizationDefaultAdapterOptions = {
    ...currentOptions,
    authenticate: sdk.security.defaultBearerAuth,
    autoApprove: true,
    customFields: {
      organization: [
        {
          name: 'capital_range',
          type: 'string',
        },
        {
          name: 'representative_person_name',
          type: 'string',
        },
        {
          name: 'establishment_date',
          type: 'date',
        },
        {
          name: 'organization_summary',
          type: 'string',
        },
        {
          name: 'industry',
          type: 'string',
        },
        {
          name: 'industry_category',
          type: 'string',
        },
        {
          name: 'business_operations',
          type: 'string',
        },
        {
          name: 'upcoming_hiring_positions',
          type: 'string',
        },
        {
          name: 'application_user_info',
          type: 'object',
        },
        {
          name: 'company_registration_form_completed',
          type: 'boolean',
        },
        {
          name: 'application_approval_date',
          type: 'string',
        },
        {
          name: 'payment_customer_id',
          type: 'string',
        },
        {
          name: 'needs_payment_method_setup',
          type: 'boolean',
        },
        {
          name: 'subscription_status',
          type: 'string',
        },
        {
          name: 'subscription_id',
          type: 'string',
        },
      ],
    },
  };

  const updatedDependencies: defaultAdapter.CreateOrganizationDefaultAdapterDependencies =
    {
      ...currentDependencies,
    };

  return [updatedOptions, updatedDependencies];
}

export async function adapterCreated(
  adapter: defaultAdapter.OrganizationDefaultAdapter,
): Promise<defaultAdapter.OrganizationDefaultAdapter> {
  let updatedAdapter = setCustomFieldValidators(adapter);
  updatedAdapter = removeValidators(updatedAdapter);
  updatedAdapter = setAdminOrganizationValidators(updatedAdapter);
  updatedAdapter = await setSideEffectHandlers(updatedAdapter);

  updatedAdapter = sdk.adapter.setEnabledAdapterMethods(updatedAdapter, [
    'getOrganization',
    'createOrganization',
    'listOrganizationsForUser',
    'listOrgUsersForOrganization',
    'updateOrganization',
    'listOrganizations',
    'createUpdateManyOrgUsers',
    'getOrgUserExistence',
    'getOrgUserRole',
  ]);

  return updatedAdapter;
}
export function beforeCreateService(
  currentConfigs: OrganizationAppConfig,
): OrganizationAppConfig {
  const updatedConfigs: OrganizationAppConfig = {
    ...currentConfigs,
    enableCompression: true,
    enableCookieParser: true,
    jsonLimit: '2mb',
  };

  return updatedConfigs;
}

export function serviceCreated() {}

type StartServiceArgs = Parameters<
  ReturnType<typeof createNodeblocksOrganizationApp>['startService']
>;

export async function beforeStartService(
  currentOptions: ServiceOpts,
): Promise<StartServiceArgs> {
  const adapter = await currentOptions.adapter;

  const updatedOptions: ServiceOpts = {
    ...currentOptions,
    customRoutes: [
      {
        handler: createWebhookHandler(adapter),
        method: 'post' as const,
        path: '/webhook/subscription',
        validators: [
          createIsWebHookAuthenticateValidator(
            getEnvString('ADAPTER_CUSTOM_STRIPE_WEBHOOK_SECRET', ''),
          ),
        ],
      },
      {
        handler: createPaymentDashboardLink(
          adapter,
          getEnvString('ADAPTER_CUSTOM_CUSTOMER_PORTAL_RETURN_URL', ''),
        ),
        method: 'post' as const,
        path: '/payment-dashboard',
        validators: [
          sdk.security.createIsAuthenticatedValidator(
            {
              authEncSecret: adapter.authSecrets.authEncSecret,
              authSignSecret: adapter.authSecrets.authSignSecret,
            },
            sdk.security.defaultBearerAuth,
          ),
          sdk.security.createIsMeValidator(
            {
              authEncSecret: adapter.authSecrets.authEncSecret,
              authSignSecret: adapter.authSecrets.authSignSecret,
            },
            {
              name: 'userId',
              type: 'body',
            },
            sdk.security.defaultBearerAuth,
          ),
        ],
      },
    ],
  };
  return [updatedOptions];
}

export function serviceStarted() {}
