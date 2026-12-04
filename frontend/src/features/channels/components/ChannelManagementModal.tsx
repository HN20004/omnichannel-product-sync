
import React, { useEffect, useMemo, useState } from 'react'
import {
  X,
  Settings2,
  Power,
  Percent,
  Loader2,
  Store,
  MessageCircle,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

import type { Channel } from '@/types'
import {
  getChannels,
  updateChannelConfig,
} from '@/features/channels/services/channelService'

interface Props {
  open: boolean
  onClose: () => void
  onSaved?: (channels: Channel[]) => void
}

interface ChannelDraft {
  markup_percent: string
  is_active: boolean
}

const ChannelManagementModal: React.FC<Props> = ({
  open,
  onClose,
  onSaved,
}) => {
  const [channels, setChannels] = useState<Channel[]>([])
  const [drafts, setDrafts] = useState<Record<string, ChannelDraft>>({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saveErrors, setSaveErrors] = useState<string[]>([])

  useEffect(() => {
    if (!open) return

    let cancelled = false

    const loadChannels = async () => {
      setLoading(true)
      setError('')
      setSuccess('')
      setSaveErrors([])

      try {
        const data = await getChannels()

        if (cancelled) return

        setChannels(data)

        const initialDrafts: Record<string, ChannelDraft> = {}

        data.forEach((channel) => {
          initialDrafts[channel.id] = {
            markup_percent: String(channel.markup_percent),
            is_active: channel.is_active,
          }
        })

        setDrafts(initialDrafts)
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err.response?.data?.detail ||
              'دریافت اطلاعات کانال‌ها با خطا مواجه شد.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadChannels()

    return () => {
      cancelled = true
    }
  }, [open])

  const changedChannels = useMemo(() => {
    return channels.filter((channel) => {
      const draft = drafts[channel.id]

      if (!draft) return false

      return (
        Number(draft.markup_percent) !== channel.markup_percent ||
        draft.is_active !== channel.is_active
      )
    })
  }, [channels, drafts])

  const updateDraft = (
    channelId: string,
    changes: Partial<ChannelDraft>
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [channelId]: {
        ...prev[channelId],
        ...changes,
      },
    }))
  }

  const handleSave = async () => {
    setError('')
    setSuccess('')
    setSaveErrors([])

    const invalidChannel = changedChannels.find((channel) => {
      const value = drafts[channel.id].markup_percent

      return (
        !value.trim() ||
        !Number.isFinite(Number(value)) ||
        Number(value) < -100
      )
    })

    if (invalidChannel) {
      setError(
        `درصد افزایش قیمت کانال «${invalidChannel.name}» معتبر نیست.`
      )
      return
    }

    if (changedChannels.length === 0) {
      setSuccess('تغییری برای ذخیره وجود ندارد.')
      return
    }

    setSaving(true)

    try {
      const results = await Promise.allSettled(
        changedChannels.map((channel) =>
          updateChannelConfig(channel.id, {
            markup_percent: Number(drafts[channel.id].markup_percent),
            is_active: drafts[channel.id].is_active,
          })
        )
      )

      const updatedChannels: Channel[] = []
      const failedChannels: string[] = []

      results.forEach((result, index) => {
        const channel = changedChannels[index]

        if (result.status === 'fulfilled') {
          updatedChannels.push(result.value)
        } else {
          failedChannels.push(channel.name)
        }
      })

      if (updatedChannels.length > 0) {
        setChannels((prev) =>
          prev.map((channel) =>
            updatedChannels.find((item) => item.id === channel.id) ||
            channel
          )
        )

        setDrafts((prev) => {
          const next = { ...prev }

          updatedChannels.forEach((channel) => {
            next[channel.id] = {
              markup_percent: String(channel.markup_percent),
              is_active: channel.is_active,
            }
          })

          return next
        })

        onSaved?.(
          channels.map(
            (channel) =>
              updatedChannels.find((item) => item.id === channel.id) ||
              channel
          )
        )
      }

      if (failedChannels.length > 0) {
        setSaveErrors(failedChannels)
        setError(
          `${failedChannels.length} کانال ذخیره نشدند. تنظیمات آن‌ها را بررسی و دوباره تلاش کن.`
        )
      } else {
        setSuccess('تنظیمات تمام کانال‌ها با موفقیت ذخیره شد.')
      }
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  const getChannelIcon = (channelType: string) => {
    if (channelType === 'marketplace') return Store
    return MessageCircle
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose()
      }}
    >
      <div
        dir="rtl"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950">
              <Settings2 size={22} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                مدیریت کانال‌ها
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                وضعیت فعالیت و قیمت‌گذاری تمام کانال‌ها
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-800"
          >
            <X size={20} />
          </button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 gap-3 border-b border-gray-100 bg-gray-50/70 px-6 py-4 dark:border-gray-800 dark:bg-gray-950/30">
          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900">
            <p className="text-xs text-gray-500">تعداد کل کانال‌ها</p>
            <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              {channels.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900">
            <p className="text-xs text-gray-500">کانال‌های فعال</p>
            <p className="mt-1 text-xl font-bold text-green-600">
              {channels.filter((channel) => drafts[channel.id]?.is_active).length}
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-gray-500">
              <Loader2 size={30} className="animate-spin text-blue-600" />
              <p className="text-sm">در حال دریافت کانال‌ها...</p>
            </div>
          ) : error && channels.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <AlertCircle size={32} className="text-red-500" />
              <p className="text-sm text-red-500">{error}</p>
              <button
                onClick={() => {
                  setError('')
                  setLoading(true)
                  getChannels()
                    .then((data) => {
                      setChannels(data)
                      setDrafts(
                        Object.fromEntries(
                          data.map((channel) => [
                            channel.id,
                            {
                              markup_percent: String(channel.markup_percent),
                              is_active: channel.is_active,
                            },
                          ])
                        )
                      )
                    })
                    .catch(() =>
                      setError('دریافت اطلاعات کانال‌ها ناموفق بود.')
                    )
                    .finally(() => setLoading(false))
                }}
                className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
              >
                <RefreshCw size={15} />
                تلاش مجدد
              </button>
            </div>
          ) : channels.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500">
              هیچ کانالی ثبت نشده است.
            </div>
          ) : (
            channels.map((channel) => {
              const draft = drafts[channel.id]
              if (!draft) return null

              const Icon = getChannelIcon(channel.channel_type)
              const isChanged = changedChannels.some(
                (item) => item.id === channel.id
              )

              return (
                <div
                  key={channel.id}
                  className={`rounded-xl border p-4 transition ${
                    isChanged
                      ? 'border-blue-300 bg-blue-50/30 dark:border-blue-800 dark:bg-blue-950/10'
                      : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900'
                  }`}
                >
                  {/* Channel header */}
                  <div className="mb-5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-gray-100 p-3 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                        <Icon size={21} />
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-gray-900 dark:text-white">
                            {channel.name}
                          </h3>

                          {isChanged && (
                            <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                              تغییر کرده
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-xs text-gray-500" dir="ltr">
                          {channel.channel_type}
                        </p>
                      </div>
                    </div>

                    {/* Active toggle */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={draft.is_active}
                      disabled={saving}
                      onClick={() =>
                        updateDraft(channel.id, {
                          is_active: !draft.is_active,
                        })
                      }
                      className={`flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition ${
                        draft.is_active
                          ? 'bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400'
                          : 'bg-gray-100 text-gray-500 dark:bg-gray-800'
                      }`}
                    >
                      <Power size={14} />
                      {draft.is_active ? 'فعال' : 'غیرفعال'}
                      <span
                        className={`relative h-5 w-9 rounded-full transition-colors ${
                          draft.is_active ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                            draft.is_active ? 'right-0.5' : 'right-[18px]'
                          }`}
                        />
                      </span>
                    </button>
                  </div>

                  {/* Markup */}
                  <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/60">
                    <label className="mb-2 flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300">
                      <span className="flex items-center gap-2">
                        <Percent size={16} />
                        درصد افزایش قیمت
                      </span>
                      <span className="text-xs text-gray-400">
                        مقدار منفی = تخفیف
                      </span>
                    </label>

                    <div className="relative">
                      <input
                        type="number"
                        min="-100"
                        step="0.1"
                        dir="ltr"
                        value={draft.markup_percent}
                        disabled={saving}
                        onChange={(e) =>
                          updateDraft(channel.id, {
                            markup_percent: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 pl-10 text-left font-semibold text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        placeholder="0"
                      />
                      <Percent
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                    </div>

                    <p className="mt-2 text-xs text-gray-400">
                      قیمت پایه × (۱ + درصد افزایش ÷ ۱۰۰)
                    </p>
                  </div>
                </div>
              )
            })
          )}

          {error && channels.length > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/20 dark:text-red-400">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <div>
                <p>{error}</p>
                {saveErrors.length > 0 && (
                  <p className="mt-1 text-xs">
                    کانال‌های ناموفق: {saveErrors.join('، ')}
                  </p>
                )}
              </div>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/20 dark:text-green-400">
              <CheckCircle2 size={18} />
              {success}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="text-xs text-gray-500">
            {changedChannels.length > 0
              ? `${changedChannels.length} کانال دارای تغییرات`
              : 'تمام تنظیمات به‌روز هستند'}
          </div>

          <div className="flex gap-2">
            <button
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              بستن
            </button>

            <button
              onClick={handleSave}
              disabled={saving || loading || changedChannels.length === 0}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <CheckCircle2 size={17} />
              )}
              {saving ? 'در حال ذخیره...' : 'ذخیره همه تغییرات'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ChannelManagementModal
