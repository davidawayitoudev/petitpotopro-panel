import api from '../config/axios';

export const adminEndpoints = {
  getAll: () => api.get('/accounts'),
};
