import React from 'react'
import { Send, Edit3 } from 'lucide-react'
import type {
  Channel,
  ChannelStatus,
  ChannelPublication,
  Product,
} from '@/types'
import { ChannelBadge } from '../../../components/ChannelBadge'

interface ProductTableProps {
  products: Product[]
  channels: Channel[]
  onEdit: (product: Product) => void
  onPublish: (productId: number) => void
  onSyncChannel: (productId: number, channelId: string) => void
  onPreviewChannel: (
    publication: ChannelPublication,
    channelName: string
  ) => void
  onRetryChannel: (
    product: Product,
    channelName: string,
    channelId: string
  ) => void
  actionLoadingId: number | null
  syncingId: string | null
  retryingId: string | null
}

const getChannelStatus = (
  product: Product,
  channelId: string
): ChannelStatus => {
  const pub = product.publications?.find((p) => p.channel_id === channelId)
  return pub ? pub.status : 'pending'
}


export const ProductTable: React.FC<ProductTableProps> = ({
  products,
  channels,
  onEdit,
  onPublish,
  onSyncChannel,
  onPreviewChannel,
  onRetryChannel,
  actionLoadingId,
  syncingId,
  retryingId,
}) => {
  if (products.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-200">
        <p className="text-slate-500 font-medium">
          هیچ محصولی یافت نشد. فایل CSV خود را بارگذاری کنید.
        </p>
      </div>
    )
  }

  const marketplaceChannel = channels.find(
    (c) => c.channel_type === 'marketplace'
  )
  const messengerChannel = channels.find((c) => c.channel_type === 'messenger')
const hasMarketplace = !!marketplaceChannel
const hasMessenger = !!messengerChannel

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">      <table className="w-full border-collapse" style={{ direction: 'rtl' }}>
      <thead className="text-slate-700 text-xs uppercase">
        <tr>
          <th className="w-16 py-3 px-4 text-center text-slate-400 font-mono text-xs uppercase">
            شناسه
          </th>
          <th className="py-3 px-5 text-right font-bold text-slate-700 text-xs uppercase">
            عنوان محصول
          </th>
          <th className="py-3 px-4 text-right font-bold text-slate-700 text-xs uppercase">
            قیمت (ریال)
          </th>
          <th className="py-3 px-4 text-right font-bold text-slate-700 text-xs uppercase">
            موجودی
          </th>
          <th className="py-3 px-12 text-center pe-0 font-bold text-slate-700 text-xs uppercase">
            وضعیت کانال‌ها
          </th>
          <th className="w-32 py-3 px-4 text-center font-semibold text-slate-600 text-xs uppercase">
            عملیات
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {products.map((product) => {
          const isLoading = actionLoadingId === product.id
          const marketplacePublication = product.publications?.find(
            (p) => p.channel_id === marketplaceChannel?.id
          )

          const messengerPublication = product.publications?.find(
            (p) => p.channel_id === messengerChannel?.id
          )
          const marketplaceStatus = marketplaceChannel
            ? getChannelStatus(product, marketplaceChannel.id)
            : 'pending'
          const messengerStatus = messengerChannel
            ? getChannelStatus(product, messengerChannel.id)
            : 'pending'



          const allSynced =
            marketplaceStatus === 'synced' && messengerStatus === 'synced'

          const isSyncingMarketplace =
            syncingId === `${product.id}-${marketplaceChannel?.id}`
          const isSyncingMessenger =
            syncingId === `${product.id}-${messengerChannel?.id}`
          const isRetryingMarketplace =
            retryingId === `${product.id}-${marketplaceChannel?.id}`
          const isRetryingMessenger =
            retryingId === `${product.id}-${messengerChannel?.id}`

          return (
            <tr
              key={product.id}
              className="group hover:bg-slate-50/80 transition-colors"              >
              <td className="w-16 py-3 px-4 text-center text-slate-400 font-mono text-xs">
                {product.id}
              </td>
              <td className="py-3 px-5">
                <div className="flex items-center gap-3">
                  {/* Product thumbnail */}
                  <div>
                    <p className="font-semibold text-sm text-slate-800">
                      {product.title}
                    </p>
                    {/* SKU or secondary information */}
                  </div>
                </div>
              </td>                <td className="py-4 px-5 text-right">
                <span className="font-bold text-slate-800 tabular-nums text-sm">
                  {product.price.toLocaleString('fa-IR')}
                </span>
                <span className="text-xs text-slate-400 mr-1">
                  ریال
                </span>
              </td>
              <td className="py-3 px-4 text-right font-semibold text-slate-600 text-sm">
                {product.stock}
              </td>
              <td className="py-3 px-4 text-right">
                <div className="flex flex-wrap gap-1.5 justify-end">
                  {marketplaceChannel && (
                    <ChannelBadge
                      channelName={marketplaceChannel.name}
                      channelType={marketplaceChannel.channel_type}
                      status={marketplaceStatus}
                      onPreview={() => {
                        if (marketplacePublication) {
                          onPreviewChannel(
                            marketplacePublication,
                            marketplaceChannel.name
                          )
                        }
                      }} onRetry={() =>
                        onRetryChannel(
                          product,
                          marketplaceChannel.name,
                          marketplaceChannel.id
                        )
                      }
                      onSync={() =>
                        onSyncChannel(product.id, marketplaceChannel.id)
                      }
                      isRetrying={isRetryingMarketplace}
                      isSyncing={isSyncingMarketplace}
                    />
                  )}
                  {messengerChannel && (
                    <ChannelBadge
                      channelName={messengerChannel.name}
                      channelType={messengerChannel.channel_type}
                      status={messengerStatus}
                      onPreview={() => {
                        if (messengerPublication) {
                          onPreviewChannel(
                            messengerPublication,
                            messengerChannel.name
                          )
                        }
                      }} onRetry={() =>
                        onRetryChannel(
                          product,
                          messengerChannel.name,
                          messengerChannel.id
                        )
                      }
                      onSync={() =>
                        onSyncChannel(product.id, messengerChannel.id)
                      }
                      isRetrying={isRetryingMessenger}
                      isSyncing={isSyncingMessenger}
                    />
                  )}
                </div>
              </td>
              <td className="py-3 px-4 ">
<div className="flex flex-col items-stretch gap-2 min-w-[120px]">                  <button
                    type="button"
                    onClick={() => onPublish(product.id)}
                    disabled={isLoading || allSynced}
className="inline-flex items-center justify-center gap-2
w-full px-3 py-2.5 text-xs font-bold cursor-pointer
text-white bg-green-600 hover:bg-green-700
disabled:bg-slate-300 disabled:cursor-not-allowed
rounded-lg shadow-sm shadow-indigo-200/50
transition-all duration-200"                  >
                    <Send
                      className={`w-3.5 h-3.5 shrink-0 ${isLoading ? 'animate-spin' : ''
                        }`}
                    />
                    {isLoading ? 'ارسال...' : 'انتشار همزمان'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(product)}
                    disabled={isLoading}
            className="inline-flex items-center justify-center gap-2
w-full px-3 py-2.5 text-xs font-semibold
text-slate-600 bg-slate-50 border border-slate-200 cursor-pointer
hover:bg-slate-100 hover:text-slate-900
rounded-lg transition-all duration-200"
                  >
                    <Edit3 className="w-3.5 h-3.5 shrink-0" />
                    ویرایش
                  </button>
                </div>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
    </div>
  )
}
