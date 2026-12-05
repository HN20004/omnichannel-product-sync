import { apiClient } from './client';
import type { Channel, Product, ProductCreateInput, ProductUpdateInput } from '@/types/index';

export const getChannels = async (): Promise<Channel[]> => {
  const response = await apiClient.get<Channel[]>('/api/channels');
  return response.data;
};

export const getProducts = async (): Promise<Product[]> => {
  const response = await apiClient.get<Product[]>('/api/products/');
  return response.data;
};

export const updateProduct = async (id: number, data: ProductUpdateInput): Promise<Product> => {
  const response = await apiClient.patch<Product>(`/api/products/${id}`, data);
  return response.data;
};

export const publishAllChannels = async (productId: number, channelIds: string[] = []) => {
  if (channelIds.length === 0) {
    throw new Error('هیچ کانالی برای انتشار انتخاب نشده است.');
  }
  const response = await apiClient.post(`/api/products/${productId}/publish`, {
    channel_ids: channelIds,
  }); return response.data;
};
export const publishAllUnpublished = async () => {
  const res = await apiClient.post('/api/products/publish-all-unpublished');
  return res?.data;
};

// تلاش مجدد یک کانال = انتشار مجدد آن کانال (فقط برای publication‌های failed/pending)
export async function retrySync(productId: number, channelId: string) {
  const response = await apiClient.post(`/api/products/${productId}/publish`, {
    channel_ids: [channelId],
  }); return response.data;
}

// همگام‌سازی (sync) یک publication موجود در یک کانال – جدا از publish
export async function syncProduct(productId: number, channelId: string) {
  
  const response = await apiClient.post(
    `/api/products/${productId}/sync/${channelId}`
  );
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

export const createProduct = async (
  data: ProductCreateInput
) => {
  const response = await apiClient.post('/api/products/', data)
  return response.data
}