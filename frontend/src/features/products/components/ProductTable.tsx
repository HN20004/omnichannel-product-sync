import React from 'react';
import { Send, Edit3 } from 'lucide-react';
import type { Channel, ChannelStatus, Product } from '@/types';
import { ChannelBadge } from '../../../components/ChannelBadge';

interface ProductTableProps {
  products: Product[];
  channels: Channel[];
  onEdit: (product: Product) => void;
  onPublish: (productId: number) => void;
  onSyncChannel: (productId: number, channelId: string) => void;
  actionLoadingId: number | null;
}

const getChannelStatus = (
  product: Product,
  channelId: string
): ChannelStatus => {
  const pub = product.publications?.find((p) => p.channel_id === channelId);
  return pub ? pub.status : 'pending';
};

export const ProductTable: React.FC<ProductTableProps> = ({
  products,
  channels,
  onEdit,
  onPublish,
  onSyncChannel,
  actionLoadingId,
}) => {
  if (products.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300">
        <p className="text-slate-500 font-medium">هیچ محصولی یافت نشد. فایل CSV خود را بارگذاری کنید.</p>
      </div>
    );
  }

  const marketplaceChannel = channels.find((c) => c.channel_type === 'marketplace');
  const messengerChannel = channels.find((c) => c.channel_type === 'messenger');

  return (
    <div className="overflow-x-auto bg-white rounded-xl border border-slate-200 shadow-sm">
      <table className="w-full text-right text-sm">
        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
          <tr>
            <th className="py-3.5 px-4">شناسه</th>
            <th className="py-3.5 px-4">عنوان محصول</th>
            <th className="py-3.5 px-4">قیمت (تومان)</th>
            <th className="py-3.5 px-4">موجودی</th>
            <th className="py-3.5 px-4">وضعیت کانال‌ها</th>
            <th className="py-3.5 px-4 text-center">عملیات</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {products.map((product) => {
            const isLoading = actionLoadingId === product.id;
            const marketplaceStatus = marketplaceChannel
              ? getChannelStatus(product, marketplaceChannel.id)
              : 'pending';
            const messengerStatus = messengerChannel
              ? getChannelStatus(product, messengerChannel.id)
              : 'pending';

            const allSynced =
              marketplaceStatus === 'synced' && messengerStatus === 'synced';

            return (
              <tr key={product.id} className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3.5 px-4 font-mono text-slate-500">{product.id}</td>
                <td className="py-3.5 px-4 font-medium text-slate-900">{product.title}</td>
                <td className="py-3.5 px-4 font-mono text-slate-700">
                  {product.price.toLocaleString('fa-IR')}
                </td>
                <td className="py-3.5 px-4 font-mono text-slate-700">{product.stock}</td>
                <td className="py-3.5 px-4">
                  <div className="flex flex-wrap gap-2">
                    {marketplaceChannel && (
                      <ChannelBadge
                        channelName={marketplaceChannel.name}
                        status={marketplaceStatus}
                        onSync={() => onSyncChannel(product.id, marketplaceChannel.id)}
                        isRetrying={isLoading}
                      />
                    )}
                    {messengerChannel && (
                      <ChannelBadge
                        channelName={messengerChannel.name}
                        status={messengerStatus}
                        onSync={() => onSyncChannel(product.id, messengerChannel.id)}
                        isRetrying={isLoading}
                      />
                    )}
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPublish(product.id)}
                      disabled={isLoading || allSynced}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-50 transition-colors"
                    >
  <Send className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
  {isLoading ? 'در حال ارسال...' : 'انتشار همزمان'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(product)}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-50 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      ویرایش
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
