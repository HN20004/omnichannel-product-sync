import { apiClient } from '@/api/client'
import type { Channel } from '@/types'

export interface ChannelConfigUpdate {
  markup_percent?: number
  is_active?: boolean
}

export const getChannels = async (): Promise<Channel[]> => {
  const response = await apiClient.get<Channel[]>('/api/channels')
  return response.data
}

export const updateChannelConfig = async (
  channelId: string,
  data: ChannelConfigUpdate
): Promise<Channel> => {
  const response = await apiClient.patch<Channel>(
    `/api/channels/${channelId}`,
    data
  )

  return response.data
}