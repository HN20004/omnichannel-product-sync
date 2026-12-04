import React from 'react';
import { CheckCircle2, AlertCircle, Clock, RotateCw, AlertTriangle } from 'lucide-react';
import type { ChannelStatus } from '@/types';

interface ChannelBadgeProps {
  channelName: string;
  status: ChannelStatus;
  onRetry?: () => void;
  onSync?: () => void;
  isRetrying?: boolean;
}

export const ChannelBadge: React.FC<ChannelBadgeProps> = ({
  channelName,
  status,
  onRetry,
  onSync,
  isRetrying = false,
}) => {
  if (status === 'synced') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5" />
        {channelName}: همگام‌سازی شده
      </span>
    );
  }

  if (status === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
        <AlertCircle className="w-3.5 h-3.5" />
        {channelName}: ناموفق
        {onRetry && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRetry();
            }}
            disabled={isRetrying}
            className="mr-1 p-0.5 hover:bg-rose-100 rounded transition-colors disabled:opacity-50"
            title="تلاش مجدد"
          >
            <RotateCw className={`w-3 h-3 ${isRetrying ? 'animate-spin' : ''}`} />
          </button>
        )}
      </span>
    );
  }

  if (status === 'out_of_sync') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
        <AlertTriangle className="w-3.5 h-3.5" />
        {channelName}: نیازمند همگام‌سازی
        {onSync && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSync();
            }}
            disabled={isRetrying}
            className="mr-1 p-0.5 hover:bg-amber-100 rounded transition-colors disabled:opacity-50"
            title="همگام‌سازی مجدد"
          >
            <RotateCw className={`w-3 h-3 ${isRetrying ? 'animate-spin' : ''}`} />
          </button>
        )}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
      <Clock className="w-3.5 h-3.5" />
      {channelName}: در انتظار
    </span>
  );
};
