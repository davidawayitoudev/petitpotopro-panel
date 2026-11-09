import { accountEndpoints } from './accounts';

export const userEndpoints = {
  getAll: accountEndpoints.getAll,
  getById: accountEndpoints.getById,
};
