import React, { useRef, useState } from 'react'
import { UploadCloud, CheckCircle2, AlertCircle } from 'lucide-react'
import { importCsv } from '@/api/products'
import { toast } from 'sonner'

interface CsvUploaderProps {
  onUploadSuccess: () => void
}

export const CsvUploader: React.FC<CsvUploaderProps> = ({ onUploadSuccess }) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
const [feedback, setFeedback] = useState<
  { type: 'success' | 'error'; message: string } | null
>(null)
const [isDragging, setIsDragging] = useState(false)
const processFiles = async (files: File[]) => {
  if (files.length === 0) return
const allowedExtensions = ['.csv', '.xlsx', '.xls', '.json']
  // اعتبارسنجی تمام فایل‌ها قبل از شروع آپلود
const invalidFiles = files.filter((file) => {
  const extension = file.name
    .slice(file.name.lastIndexOf('.'))
    .toLowerCase()

  return !allowedExtensions.includes(extension)
})
  if (invalidFiles.length > 0) {
    setFeedback({
      type: 'error',
      message: `فقط فایل CSV مجاز است. فایل‌های نامعتبر: ${invalidFiles.map((f) => f.name).join('، ')}`,
    })
    e.target.value = ''
    return
  }

  setIsUploading(true)
  setFeedback(null)

  let successCount = 0
  let failedFiles: string[] = []

  try {
    // آپلود فایل‌ها به ترتیب
    for (const file of files) {
      try {
        await importCsv(file)
        successCount++
} catch (error: any) {
  failedFiles.push(file.name)

  toast.error(
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    `خطا در آپلود فایل ${file.name}`
  )
      }
    }

    if (failedFiles.length === 0) {
      setFeedback({
        type: 'success',
        message: `${successCount} فایل با موفقیت بارگذاری و محصولات همگام شدند.`,
      })
      onUploadSuccess()
    } else if (successCount > 0) {
      setFeedback({
        type: 'error',
        message: `${successCount} فایل موفق و ${failedFiles.length} فایل ناموفق بود: ${failedFiles.join('، ')}`,
      })
      onUploadSuccess()
    } else {
      setFeedback({
        type: 'error',
        message: 'بارگذاری تمام فایل‌ها ناموفق بود. فرمت و محتوای فایل‌ها را بررسی کنید.',
      })
    }
  } finally {
    setIsUploading(false)

  }
}

const handleFileChange = async (
  e: React.ChangeEvent<HTMLInputElement>
) => {
  const files = Array.from(e.target.files || [])
  await processFiles(files)
  e.target.value = ''
}

const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
  e.preventDefault()
  if (!isUploading) setIsDragging(true)
}

const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
  e.preventDefault()

  // جلوگیری از خاموش شدن Drag هنگام ورود به عناصر داخلی
  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
    setIsDragging(false)
  }
}

const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
  e.preventDefault()
  setIsDragging(false)

  if (isUploading) return

  const files = Array.from(e.dataTransfer.files)
  await processFiles(files)
}
  return (
<div
  onDragOver={handleDragOver}
  onDragLeave={handleDragLeave}
  onDrop={handleDrop}
  className={`bg-white border rounded-2xl p-6 shadow-sm transition-all duration-200 ${
    isDragging
      ? 'border-brand-500 border-dashed bg-brand-50 ring-2 ring-brand-100'
      : 'border-slate-200'
  }`}
>      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            ورود دسته‌ای محصولات (CSV)
          </h3>
          <p className="text-xs text-slate-500 mt-1">
فایل‌ها را اینجا رها کنید یا برای انتخاب کلیک کنید.
(CSV, XLSX, XLS, JSON)          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            multiple // این را اضافه کن
            accept=".csv, .xlsx, .xls, .json" // پسوندها را گسترش بده
            className="hidden"
            id="csv-file-input"
            onChange={handleFileChange}
            disabled={isUploading}
          />
          <label
            htmlFor="csv-file-input"
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl cursor-pointer transition-all duration-200 shadow-sm ${isUploading
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-brand-600 hover:bg-brand-700 text-white'
              }`}
          >
            <UploadCloud className="w-4 h-4 shrink-0" />
            {isUploading ? 'در حال پردازش...' : 'انتخاب و آپلود فایل'}
          </label>
        </div>
      </div>

      {feedback && (
        <div
          className={`mt-4 flex items-center gap-2.5 text-xs font-medium p-3 rounded-xl border ${feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
              : 'bg-rose-50 text-rose-700 border-rose-100'
            }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}
    </div>
  )
}
