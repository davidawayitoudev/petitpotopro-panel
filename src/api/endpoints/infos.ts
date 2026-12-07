// api/endpoints/infos.ts — enrichi avec tournoiId
import axiosInstance from '../config/axios';

export const infoEndpoints = {
  getAll: (params?: { tournoiId?: string }) =>
    axiosInstance.get('/infos', { params }),

  getById: (id: string) =>
    axiosInstance.get(`/infos/${id}`),

  search: (query: string, params?: { tournoiId?: string }) =>
    axiosInstance.get(`/infos/search?q=${query}`, { params }),

  create: (formData: FormData, tournoiId: string) =>
    axiosInstance.post('/infos', formData, {
      params: { tournoiId },
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  update: (formData: FormData, id: string) =>
    axiosInstance.patch('/infos', formData, {
      params: { id },
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  updateState: (id: string, params?: { tournoiId?: string }) =>
    axiosInstance.patch(`/infos/state/${id}`, {}, { params }),

  delete: (id: string) =>
    axiosInstance.delete(`/infos/${id}`),
};