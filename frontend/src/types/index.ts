export type ChannelStatus = 'pending' | 'synced' | 'failed' | 'out_of_sync';

export interface ChannelPublication {
  id: number;
  product_id: number;
  channel_id: string;
  status: ChannelStatus;
  external_id?: string | null;
  error_message?: string | null;
  synced_at?: string | null;
}

export interface Product {
  id: number;
  title: string;
  price: number;
  stock: number;
  category?: string;
  description?: string | null;
  sync_status: 'synced' | 'out_of_sync' | 'failed' | 'pending';
  publications?: ChannelPublication[];
}

export interface ProductCreateInput {
  title: string;
  price: number;
  stock: number;
  category?: string;
  description?: string;
}

export interface ProductUpdateInput {
  title?: string;
  price?: number;
  stock?: number;
  category?: string;
  description?: string;
}

export interface Channel {
  id: string;
  name: string;
  channel_type: string;
  markup_percent: number;
  min_description_length: number;
  is_active: boolean;
}
