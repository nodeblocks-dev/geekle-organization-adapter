import {defaultAdapter} from '@basaldev/blocks-organization-service';
import {adapter as adapterSdk} from '@basaldev/blocks-backend-sdk';
import {CustomFieldsValidator} from '../types';
import {applicationRequiredFieldsValidator} from './application-user-info.validator';
import {capitalRangeValidator} from './capital-range.validator';
import {duplicateApplicationsValidator} from './duplicate-applications.validator';
import {preventUpdatingStatusValidator} from './prevent-updating-status.validator';
import {setCreateOrganizationValidators} from './create-organization-validators';

const customFieldsValidators: Array<CustomFieldsValidator> = [
  applicationRequiredFieldsValidator,
  capitalRangeValidator,
  duplicateApplicationsValidator,
  preventUpdatingStatusValidator,
  setCreateOrganizationValidators,
];

export const setCustomFieldValidators = (
  adapter: defaultAdapter.OrganizationDefaultAdapter,
) => {
  for (const validator of customFieldsValidators) {
    adapter = validator(adapter);
  }
  return adapter;
};

export const removeValidators = (
  adapter: defaultAdapter.OrganizationDefaultAdapter,
) => {
  adapter = adapterSdk.removeValidator(
    adapter,
    'getOrganization',
    'authentication',
  );
  return adapterSdk.removeValidator(
    adapter,
    'createOrganization',
    'validateOwnerOrganizationNameNotExist',
  );
};
