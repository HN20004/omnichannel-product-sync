import React from 'react'
import { CheckCircle2, AlertCircle,RotateCw, Edit3 } from 'lucide-react'
import type { ChannelPublication } from '@/types'
import { Modal } from '../../../components/ui/Modal'

interface PreviewModalProps {
  publication: ChannelPublication
  channelName: string
  isOpen: boolean
  onClose: () => void
  onEdit?: () => void 
    onRetry?: () => void
  isRetrying?: boolean
     
}

export const PreviewModal: React.FC<PreviewModalProps> = ({
  publication,
  channelName,
  isOpen,
  onClose,
  onEdit,
  onRetry,
  isRetrying,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`پیش نمایش انتشار در ${channelName}`}
      maxWidth="lg"
    >
      <div className="space-y-5">
        {/* محصول */}
        {/* اطلاعات انتشار */}
<div className="grid grid-cols-2 gap-3">
  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
    <p className="text-xs text-slate-500">قیمت انتشار</p>
    <p className="font-bold text-slate-900 mt-1">
      {publication.synced_price?.toLocaleString('fa-IR') ?? '-'} ریال
    </p>
  </div>

  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
    <p className="text-xs text-slate-500">موجودی انتشار</p>
    <p className="font-bold text-slate-900 mt-1">
      {publication.synced_stock?.toLocaleString('fa-IR') ?? '-'} عدد
    </p>
  </div>
</div>

{publication.status === 'synced' ? (
  <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-emerald-200 bg-emerald-50">
    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
    <div>
      <h5 className="font-semibold text-emerald-800">
        انتشار با موفقیت انجام شد
      </h5>
      <p className="text-xs text-emerald-700 mt-0.5">
        نسخه ثبت‌شده در کانال {channelName}
      </p>
    </div>
  </div>
) : publication.status === 'failed' ? (
  <div className="p-4 rounded-xl border border-rose-200 bg-rose-50">
    <div className="flex items-center gap-2">
      <AlertCircle className="w-5 h-5 text-rose-600" />
      <h5 className="font-semibold text-rose-800">
        انتشار با خطا مواجه شد
      </h5>
    </div>

    <p className="text-sm text-rose-700 mt-2">
      {publication.last_error_message || 'خطای نامشخص'}
    </p>

    {publication.last_error_code && (
      <p className="text-xs text-rose-500 mt-2">
        کد خطا: {publication.last_error_code}
      </p>
    )}

<div className="flex items-center justify-end gap-2 mt-4">
  {onRetry && (
    <button
      type="button"
      onClick={onRetry}
      disabled={isRetrying}
      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-xl disabled:opacity-50"
    >
      <RotateCw className={`w-4 h-4 ${isRetrying ? 'animate-spin' : ''}`} />
      {isRetrying ? 'در حال تلاش مجدد...' : 'تلاش مجدد'}
    </button>
  )}
  {onEdit && (
    <button
      type="button"
      onClick={onEdit}
      disabled={isRetrying}
      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-rose-700 bg-white border border-rose-200 rounded-xl hover:bg-rose-100 disabled:opacity-50"
    >
      <Edit3 className="w-4 h-4" />
      ویرایش محصول
    </button>
  )}
</div>
  </div>
) : null}
{publication?.rendered_preview && (
  <div className="rounded-xl border border-slate-200 overflow-hidden">
    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
      <h5 className="text-sm font-semibold text-slate-700">
        محتوای نهایی منتشرشده
      </h5>
    </div>

    <div className="p-4">
      <pre
        dir="auto"
        className="whitespace-pre-wrap break-words text-sm text-slate-700 leading-7 font-sans"
      >
        {publication?.rendered_preview}
      </pre>
    </div>
  </div>
)}
       
      </div>
    </Modal>
  )
}