import React from 'react'
import {  AlertCircle, RotateCw, Edit3 } from 'lucide-react'
import type { Product } from '@/types'
import { Modal } from '../../../components/ui/Modal'

interface ErrorModalProps {
  product: Product
  channelName: string
  errorMessage: string | null
  isOpen: boolean
  onClose: () => void
  onRetry: () => void
  onEdit: () => void
  isRetrying: boolean
  zIndex?: number
}

export const ErrorModal: React.FC<ErrorModalProps> = ({
  product,
  channelName,
  errorMessage,
  isOpen,
  onClose,
  onRetry,
  onEdit,
  isRetrying,
  zIndex = 50,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`خطا در انتشار در ${channelName}`}
      maxWidth="lg"
      zIndex={zIndex}
    >
      <div className="space-y-5">
        {/* محصول */}
        <div className="flex items-center gap-4 p-4 bg-rose-50 rounded-xl border border-rose-100">
          <div className="w-16 h-16 rounded-xl bg-white border border-rose-200 flex items-center justify-center text-rose-400 shrink-0">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-slate-900 text-right">{product.title}</h4>
            <p className="text-sm text-slate-500 mt-1">
              قیمت: {product.price.toLocaleString('fa-IR')} تومان |
              موجودی: {product.stock}
            </p>
          </div>
        </div>

        {/* خطا */}
        <div className="p-4 rounded-xl border border-rose-200 bg-white">
          <h5 className="font-semibold text-rose-800 mb-2 text-right">جزئیات خطا</h5>
          <div className="bg-rose-50 p-3 rounded-lg text-xs text-rose-700 font-mono text-right break-all overflow-x-auto">
            {errorMessage || 'خطای نامشخص در انتشار محصول'}
          </div>
        </div>

        {/* دکمه‌های اقدام */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onRetry}
            disabled={isRetrying}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
          >
            {isRetrying ? (
              <RotateCw className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <RotateCw className="w-4 h-4 shrink-0" />
            )}
            {isRetrying ? 'در حال تلاش مجدد...' : 'تلاش مجدد'}
          </button>
          <button
            type="button"
            onClick={onEdit}
            disabled={isRetrying}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-brand-600 bg-brand-50 border border-brand-100 rounded-lg hover:bg-brand-100 hover:text-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 shrink-0" />
            ویرایش محصول
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={isRetrying}
            className="px-4 py-2.5 text-xs font-medium text-slate-600 bg-transparent border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            بستن
          </button>
        </div>
      </div>
    </Modal>
  )
}