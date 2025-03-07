import { crypto, security } from "@basaldev/blocks-backend-sdk";
import { UserDefaultAdapterAPI } from "@basaldev/blocks-default-adapter-api";
import { UserDefaultAdapterRestSdk } from "@basaldev/blocks-default-adapter-api";
import { defaultAdapter } from "@basaldev/blocks-organization-service";

export function getEnvString(name: string, defaultValue?: string): string {
  const value = process.env[name] || defaultValue;
  if (typeof defaultValue !== 'undefined' && !value) {
    throw new Error(`${name} not set`);
  }
  return value || '';
}

export function getEnvBool(name: string, defaultValue = false): boolean {
  const value = process.env[name] || defaultValue;
  if (
    typeof defaultValue !== 'undefined' &&
    typeof defaultValue !== 'boolean' &&
    typeof defaultValue !== 'string'
  ) {
    throw new Error(`${name} not set`);
  }
  return value === 'true' || value === true;
}

export function getAdminUserApi(adapter: defaultAdapter.OrganizationDefaultAdapter): UserDefaultAdapterAPI {
  return new UserDefaultAdapterRestSdk(
    getEnvString('ADAPTER_CUSTOM_ADMIN_USER_ENDPOINT', ''),
    crypto.generateAppAccessToken(
      {
        authEncSecret: adapter.authSecrets.authEncSecret,
        authSignSecret: adapter.authSecrets.authSignSecret,
      },
      adapter.adapterName
    ),
    security.defaultCookieAuth
  );
}

