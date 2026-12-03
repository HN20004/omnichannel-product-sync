import React, { useRef, useState } from 'react';
import { UploadCloud, CheckCircle2, AlertCircle } from 'lucide-react';
import { importCsv } from '@/api/products';

interface CsvUploaderProps {
  onUploadSuccess: () => void;
}

export const CsvUploader: React.FC<CsvUploaderProps> = ({ onUploadSuccess }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      setFeedback({ type: 'error', message: 'لطفاً فقط فایل با پسوند .csv انتخاب کنید.' });
      return;
    }

    setIsUploading(true);
    setFeedback(null);

    try {
      const response = await importCsv(file);
      setFeedback({
        type: 'success',
        message: response.message || 'فایل با موفقیت بارگذاری و محصولات همگام شدند.',
      });
      onUploadSuccess();
    } catch {
      setFeedback({
        type: 'error',
        message: 'خطا در بارگذاری فایل CSV. فرمت فایل را بررسی کنید.',
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">ورود دسته‌ای محصولات (CSV)</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            فایل CSV شامل فیلدهای title, price, stock, category را انتخاب کنید.
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            id="csv-file-input"
            onChange={handleFileChange}
            disabled={isUploading}
          />
          <label
            htmlFor="csv-file-input"
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg cursor-pointer transition-colors shadow-sm ${
              isUploading
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            <UploadCloud className="w-4 h-4" />
            {isUploading ? 'در حال پردازش...' : 'انتخاب و آپلود فایل'}
          </label>
        </div>
      </div>

      {feedback && (
        <div
          className={`mt-3 flex items-center gap-2 text-xs p-2.5 rounded-lg border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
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
  );
};
