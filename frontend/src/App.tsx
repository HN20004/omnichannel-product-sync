import './App.css'
import { useState, useEffect } from 'react'
import type { Channel, Product, ProductUpdateInput } from '@/types'
import {
  getChannels,
  getProducts,
  syncProduct,
  publishAllChannels,
  updateProduct,
  publishAllUnpublished,
} from '@/api/products'
import { ProductTable } from '@/features/products/components/ProductTable'
import { EditProductModal } from '@/features/products/components/EditProductModal'
import { CsvUploader } from '@/features/products/components/CsvUploader'
import { PreviewModal } from '@/features/products/components/PreviewModal'
import { ErrorModal } from '@/features/products/components/ErrorModal'
import { Toaster, toast } from 'sonner'
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react'
import { Plus } from 'lucide-react'
import { ProductFormModal } from '@/features/products/components/ProductFormModal'
import { Settings2 } from 'lucide-react'
import ChannelManagementModal from './features/channels/components/ChannelManagementModal'

export default function App() {
  const [isChannelModalOpen, setIsChannelModalOpen] = useState(false)
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [errorProduct, setErrorProduct] = useState<{ product: Product; channelName: string; channelId: string; errorMessage: string | null } | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const activeChannelIds = channels.filter((c) => c.is_active).map((c) => c.id);

  // یک پارامتر silent اضافه می‌کنیم تا در رفرش‌های پس از اکشن، کل جدول نپره
  const fetchProducts = async (isInitialLoad = false) => {
    if (isInitialLoad) {
      setLoading(true);
    }
    try {
      const data = await getProducts();
      setProducts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در دریافت لیست محصولات');
    } finally {
      if (isInitialLoad) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const [prodData, channelData] = await Promise.all([
          getProducts(),
          getChannels(),
        ]);
        if (!ignore) {
          setProducts(prodData);
          setChannels(channelData);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'خطا در دریافت اطلاعات اولیه');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  const handlePublish = async (productId: number) => {
    if (activeChannelIds.length === 0) {
      toast.error('هیچ کانال فعال برای انتشار یافت نشد.');
      return;
    }
    setActionLoadingId(productId);
    try {
      // انتشار همزمان در همه کانال‌ها (اسکیما بک‌اند: channel_ids)
      await publishAllChannels(productId, activeChannelIds)
      toast.success('محصول با موفقیت در همه کانال‌ها منتشر شد.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'خطا در انتشار محصول در کانال‌ها')
    } finally {
      setActionLoadingId(null);
      await fetchProducts();
    }
  };

  const extractErrorMessage = (err: unknown, fallback: string): string => {
    if (err && typeof err === 'object' && 'response' in err) {
      const axiosErr = err as {
        response?: { data?: { detail?: string; message?: string } }
      }
      if (
        axiosErr.response?.data?.detail &&
        typeof axiosErr.response.data.detail === 'string'
      ) {
        return axiosErr.response.data.detail
      }
      if (
        axiosErr.response?.data?.message &&
        typeof axiosErr.response.data.message === 'string'
      ) {
        return axiosErr.response.data.message
      }
    }
    return err instanceof Error ? err.message : fallback
  }

  const handleSync = async (
    productId: number,
    channelId: string
  ) => {
    await handleSyncChannel(productId, channelId)
    await fetchProducts()
  };
  const [selectedPublication, setSelectedPublication] =
    useState<ChannelPublication | null>(null)

  const [selectedChannelName, setSelectedChannelName] = useState('')

  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const handlePreviewChannel = (
    publication: ChannelPublication,
    channelName: string
  ) => {
    setSelectedPublication(publication)
    setSelectedChannelName(channelName)
    setIsPreviewOpen(true)
  }
  const handleRetryChannel = async (
    product: Product,
    channelName: string,
    channelId: string
  ) => {
    const key = `${product.id}-${channelId}`
    setRetryingId(key)
    setErrorProduct(null)
    try {
      await publishAllChannels(product.id, [channelId])
      toast.success('تلاش مجدد با موفقیت انجام شد.')
    } catch (err) {
      setErrorProduct({
        product,
        channelName,
        channelId,
        errorMessage: extractErrorMessage(
          err,
          'خطا در تلاش مجدد برای انتشار محصول'
        ),
      })
    } finally {
      setRetryingId(null)
    }
  }

  const handleSyncChannel = async (
    productId: number,
    channelId: string
  ) => {
    const product = products.find((p) => p.id === productId)
    const channelName = channels.find((c) => c.id === channelId)?.name || 'کانال'
    const key = `${productId}-${channelId}`
    setSyncingId(key)
    try {
      await syncProduct(productId, channelId)
      toast.success('همگام‌سازی با موفقیت انجام شد.')
    } catch (err) {
      if (product) {
        setErrorProduct({
          product,
          channelName,
          channelId,
          errorMessage: extractErrorMessage(err, 'خطا در همگام‌سازی محصول'),
        })
      }
    } finally {
      setSyncingId(null)
    }
  }

  const handleEditSubmit = async (productId: number, data: ProductUpdateInput) => {
    setActionLoadingId(productId);
    try {
      await updateProduct(productId, data)
      toast.success('פרטי محصول با موفقیت بروزرسانی شد.')
      await fetchProducts()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'خطا در بروزرسانی محصول')
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleEditSuccess = async () => {
    setEditingProduct(null);
    setErrorProduct(null);
    await fetchProducts();
  };
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-6 font-vazirmatn">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* نوار بالایی و آپلود CSV */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              داشبورد همگام‌سازی چندکاناله
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              مدیریت لحظه‌ای محصولات، موجودی و وضعیت سینک کانال‌های فروش
            </p>
            {loading ? null : activeChannelIds.length === 0 && (
              <p className="text-xs font-medium text-brand-700 bg-brand-50 border border-brand-100 px-3 py-2 mt-3 inline-flex items-center gap-2 rounded-xl">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                هیچ کانال فعال برای انتشار یافت نشد
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
  onClick={async () => {
    try {
      const res = await publishAllUnpublished();
      toast.success(`${res.published_count} محصول منتشر شد`);
      await fetchProducts();
    } catch {
      toast.error('خطا در انتشار گروهی');
    }
  }}
  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
>
  انتشار همه محصولات منتشر نشده
</button>

            <button
              onClick={() => setIsChannelModalOpen(true)}
              className="flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
            >
              <Settings2 size={18} />
              مدیریت کانال‌ها
            </button>
            <button
              onClick={() => setIsProductModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              افزودن محصول
            </button>
          </div>


        </header>

        {/* نمایش موفقیت بارگذاری CSV */}
        {/* <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm font-medium hidden md:block">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>فایل با موفقیت بارگذاری و محصولات همگام شدند.</span>
        </div> */}
        <div className="w-full">
          <CsvUploader onUploadSuccess={fetchProducts} />
        </div>


        {/* مدیریت خطا */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => fetchProducts()}
              className="underline font-semibold hover:text-rose-800 transition-colors"
            >
              تلاش مجدد
            </button>
          </div>
        )}

        {/* محتوای اصلی: جدول محصولات */}
        <main className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-500 font-medium flex flex-col items-center gap-2">
              <Clock className="w-6 h-6 animate-spin text-slate-400" />
              <span>در حال بارگذاری اطلاعات محصولات...</span>
            </div>
          ) : (
            <ProductTable
              products={products}
              channels={channels}
              onEdit={(prod) => setEditingProduct(prod)}
              onPublish={handlePublish}
              onSyncChannel={handleSyncChannel}
              onPreviewChannel={handlePreviewChannel}
              onRetryChannel={handleRetryChannel}
              actionLoadingId={actionLoadingId}
              syncingId={syncingId}
              retryingId={retryingId}

            />
          )}
        </main>

        {/* مودال ویرایش */}
        {editingProduct && (
          <EditProductModal
            key={editingProduct.id}
            product={editingProduct}
            isOpen={Boolean(editingProduct)}
            onClose={() => setEditingProduct(null)}
            onSubmit={handleEditSubmit}
            onSuccess={handleEditSuccess}
            zIndex={70}
          />
        )}
      </div>

   {isPreviewOpen && (
        <PreviewModal
          publication={selectedPublication}
          channelName={selectedChannelName}
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          
        />
      )}

      {errorProduct && (
        <ErrorModal
          product={errorProduct.product}
          channelName={errorProduct.channelName}
          errorMessage={errorProduct.errorMessage}
          isOpen={Boolean(errorProduct)}
          onClose={() => setErrorProduct(null)}
          onRetry={() => {
            if (errorProduct) {
              handleRetryChannel(
                errorProduct.product,
                errorProduct.channelName,
                errorProduct.channelId
              )
            }
          }}
          onEdit={() => {
            setEditingProduct(errorProduct?.product ?? null)
          }}
          isRetrying={retryingId !== null}
          zIndex={60}
        />
      )}
      <ProductFormModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        onSuccess={fetchProducts}
      />
      <ChannelManagementModal
        open={isChannelModalOpen}
        onClose={() => setIsChannelModalOpen(false)}
        onSaved={(updatedChannels) => {
          setChannels(updatedChannels)
        }}
      />
      <Toaster position="top-center" richColors dir="rtl" />

    </div>
  );
}
