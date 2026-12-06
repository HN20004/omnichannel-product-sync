import { AlertCircle, CheckCircle2, Clock, Eye, RotateCw } from "lucide-react"
import channelLogo from "@/assets/icons/channelIcon.png"
import marketplaceLogo from "@/assets/icons/marketplace.png"
import type { ChannelStatus } from '@/types'
const ICON_SIZE = 'w-5 h-5'
const BADGE_WIDTH = 'min-w-[100px]'

  interface ChannelBadgeProps {
    channelName: string
    channelType: 'marketplace' | 'social' | string
    status: ChannelStatus
    onPreview?: () => void
    onRetry?: () => void
    onSync?: () => void
    isRetrying?: boolean
    isSyncing?: boolean
  }

export const ChannelBadge: React.FC<ChannelBadgeProps> = ({
  channelName,
  channelType,
  status,
  onPreview,
  onRetry,
  onSync,
  isRetrying = false,
  isSyncing = false,
}) => {
  const channelIcon = channelType === 'marketplace' ? marketplaceLogo : channelLogo

  const statusIcon =
    status === 'synced' ? (
      <CheckCircle2 className={`${ICON_SIZE} shrink-0 text-emerald-600`} />
    ) : status === 'failed' ? (
      <AlertCircle className={`${ICON_SIZE} shrink-0 text-rose-600`} />
    ) : status === 'out_of_sync' ? (
      <RotateCw className={`w-4 h-4 shrink-0 ${isSyncing ? 'animate-spin' : ''} text-amber-600`} />
    ) : (
      <Clock className={`${ICON_SIZE} shrink-0 text-slate-400`} />
    )

  const badgeBase = `flex flex-col items-center gap-1 px-2.5 py-1 rounded-lg ${BADGE_WIDTH} shrink-0`

  if (status === 'synced') {
    return (
      <div
        className={`${badgeBase} border border-emerald-200 bg-emerald-50 text-emerald-700 ${onPreview ? 'cursor-pointer hover:bg-emerald-100' : ''} transition-all duration-200`}
        onClick={onPreview}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onPreview?.()}
      >
        <img
          src={channelIcon}
          alt={channelName}
          className="w-8 h-8 shrink-0 rounded-lg object-contain"
        />

        <span className="text-xs font-semibold text-slate-700 truncate max-w-full">
          {channelName}
        </span>

        {statusIcon}      </div>
    )
  }

  if (status === 'failed') {
    return (
      <div
        className={`${badgeBase} border border-rose-200 bg-rose-50 text-rose-700`}
      >
        <img
          src={channelIcon}
          alt={channelName}
          className="w-8 h-8 shrink-0 rounded-lg object-contain"
        />

        <span className="text-xs font-semibold text-slate-700 truncate max-w-full">
          {channelName}
        </span>

        {statusIcon}

        <div className="flex items-center gap-1">
          {onRetry && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onRetry()
              }} disabled={isRetrying}
              className="p-1.5 rounded-md hover:bg-rose-100 disabled:opacity-50"
              title="تلاش مجدد"
            >
              <RotateCw
                className={`w-3.5 h-3.5 text-rose-600 ${isRetrying ? 'animate-spin' : ''
                  }`}
              />
            </button>
          )}

          {onPreview && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onPreview()
              }} className="p-1.5 rounded-md hover:bg-rose-100"
              title="مشاهده جزئیات خطا"
            >
              <Eye className="w-3.5 h-3.5 text-rose-600" />
            </button>
          )}
        </div>
      </div>
    )
  }

  if (status === 'out_of_sync') {
    return (
      <div
        className={`${badgeBase} border border-amber-200 bg-amber-50 text-amber-700 cursor-pointer hover:bg-amber-100 transition-all duration-200`}
        onClick={onSync}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onSync?.()}
      >
        <img
          src={channelIcon}
          alt={channelName}
          className="w-8 h-8 shrink-0 rounded-lg object-contain"
        />

        <span className="text-xs font-semibold text-slate-700 truncate max-w-full">
          {channelName}
        </span>

        {statusIcon}      </div>
    )
  }

  return (
    <div
      className={`${badgeBase} border border-slate-200 bg-slate-50 text-slate-600`}
    >
      <img
        src={channelIcon}
        alt={channelName}
        className="w-8 h-8 shrink-0 rounded-lg object-contain"
      />

      <span className="text-xs font-semibold text-slate-700 truncate max-w-full">
        {channelName}
      </span>

      {statusIcon}
    </div>
  )
}
