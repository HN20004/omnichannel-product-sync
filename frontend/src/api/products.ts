import { apiClient } from './client';
import type { Product, ProductUpdateInput } from '@/types/index';

export const getProducts = async (): Promise<Product[]> => {
  const response = await apiClient.get<Product[]>('/api/products/');
  return response.data;
};

export const updateProduct = async (id: number, data: ProductUpdateInput): Promise<Product> => {
  const response = await apiClient.patch<Product>(`/api/products/${id}`, data);
  return response.data;
};

export const publishAllChannels = async (
  productId: number,
  channelIds: ('marketplace' | 'messenger')[] = ['marketplace', 'messenger']
) => {
  const response = await apiClient.post(`/api/products/${productId}/publish`, {
    channel_ids: channelIds,
  });
  return response.data;
};

export async function retrySync(
  productId: number,
  channel: 'marketplace' | 'messenger'
) {
  const response = await apiClient.post(`/api/products/${productId}/publish`, {
    channel_ids: [channel],
  });
  return response.data;
}

export const importCsv = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/api/products/import-csv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};
