export type ChannelStatus = 'pending' | 'synced' | 'failed' | 'out_of_sync';

export interface ChannelPublication {
  id: number;
  product_id: number;
  channel: 'marketplace' | 'messenger';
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
  category: string;
  description?: string | null;
  sync_status: 'synced' | 'out_of_sync' | 'failed' | 'pending';
  publications?: ChannelPublication[];
}

export interface ProductCreateInput {
  title: string;
  price: number;
  stock: number;
  category: string;
  description?: string;
}

export interface ProductUpdateInput {
  title?: string;
  price?: number;
  stock?: number;
  category?: string;
  description?: string;
}
