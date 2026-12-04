import React, { useState } from 'react'
import type { FormEvent } from 'react'
import type { CreateProductInput } from '@/api/products'

interface ProductFormProps {
  onSubmit: (data: CreateProductInput) => void
  isSubmitting: boolean
  onCancel: () => void
}

export const ProductForm: React.FC<ProductFormProps> = ({
  onSubmit,
  isSubmitting,
  onCancel,
}) => {
  const [formData, setFormData] = useState<CreateProductInput>({
    title: '',
    price: 0,
    stock: 0,
    category: '',
    description: '',
  })

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]:
        name === 'price' || name === 'stock'
          ? value === '' ? 0 : Number(value)
          : value,
    }))
  }

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!formData.title.trim() || formData.title.trim().length < 1) {
      return
    }

    if (!Number.isInteger(formData.price) || formData.price <= 0) {
      return
    }

    if (!Number.isInteger(formData.stock) || formData.stock < 0) {
      return
    }

    onSubmit({
      ...formData,
      title: formData.title.trim(),
      category: formData.category?.trim() || undefined,
      description: formData.description?.trim() || undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" dir="rtl">

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          عنوان محصول *
        </label>
        <input
          type="text"
          name="title"
          value={formData.title}
          onChange={handleChange}
          placeholder="مثلاً گوشی سامسونگ"
          required
          minLength={1}
          disabled={isSubmitting}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            قیمت (ریال) *
          </label>
          <input
            type="number"
            name="price"
            value={formData.price || ''}
            onChange={handleChange}
            placeholder="150000000"
            min={1}
            step={1}
            required
            disabled={isSubmitting}
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            موجودی
          </label>
          <input
            type="number"
            name="stock"
            value={formData.stock}
            onChange={handleChange}
            min={0}
            step={1}
            disabled={isSubmitting}
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          دسته‌بندی
        </label>
        <input
          type="text"
          name="category"
          value={formData.category}
          onChange={handleChange}
          placeholder="مثلاً موبایل"
          disabled={isSubmitting}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          توضیحات
        </label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="توضیحات محصول را وارد کنید..."
          rows={4}
          disabled={isSubmitting}
          className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          انصراف
        </button>

        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
        >
          {isSubmitting ? 'در حال ثبت...' : 'ثبت محصول'}
        </button>
      </div>
    </form>
  )
}