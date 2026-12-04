import React, { useState } from 'react'
import { X, PackagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { createProduct } from '@/api/products'
import type { CreateProductInput } from '@/api/products'
import { ProductForm } from './ProductForm'

interface ProductFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen) return null

  const handleSubmit = async (data: CreateProductInput) => {
    setIsSubmitting(true)

    try {
      await createProduct(data)

      toast.success('محصول با موفقیت ثبت شد.')

      onClose()
      onSuccess()
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        'خطا در ثبت محصول. لطفاً دوباره تلاش کنید.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose()
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-xl"
        dir="rtl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <PackagePlus className="h-5 w-5" />
            </div>

            <div>
              <h2
                id="product-modal-title"
                className="text-base font-bold text-slate-900"
              >
                افزودن محصول جدید
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                اطلاعات محصول را وارد کنید.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="بستن"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          <ProductForm
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  )
}