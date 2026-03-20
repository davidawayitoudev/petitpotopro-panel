// api/endpoints/infos.ts

import axiosInstance from "../config/axios";

export const infoEndpoints = {
  getAll: () =>
    axiosInstance.get('/infos'),

  getById: (id: string) =>
    axiosInstance.get(`/infos/${id}`),

  create: (formData: FormData) =>
    axiosInstance.post('/infos', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  update: (formData: FormData) =>
    axiosInstance.patch('/infos', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  delete: (id: string) =>
    axiosInstance.delete(`/infos/${id}`),
};