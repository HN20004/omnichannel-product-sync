import './App.css'
import { useState, useEffect } from 'react';
import type { Channel, Product, ProductUpdateInput } from '@/types';
import {
  getChannels,
  getProducts,
  syncProduct,
  publishAllChannels,
  updateProduct,
} from '@/api/products';
import { ProductTable } from '@/features/products/components/ProductTable';
import { EditProductModal } from '@/features/products/components/EditProductModal';
import { CsvUploader } from '@/features/products/components/CsvUploader';
import { Toaster, toast } from 'sonner';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);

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
      await publishAllChannels(productId, activeChannelIds);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'خطا در انتشار محصول در کانال‌ها');
    } finally {
      setActionLoadingId(null);
      await fetchProducts();
    }
  };

  const handleSync = async (
    productId: number,
    channelId: string
  ) => {
    setActionLoadingId(productId);
    try {
      // همگام‌سازی = به‌روزرسانی محصول در کانال بدون دوباره publish کردن
      await syncProduct(productId, channelId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'خطا در همگام‌سازی محصول')
    } finally {
      setActionLoadingId(null);
      await fetchProducts()
    }
  };

  const handleEditSubmit = async (productId: number, data: ProductUpdateInput) => {
    setActionLoadingId(productId);
    try {
      await updateProduct(productId, data);
      await fetchProducts();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'خطا در بروزرسانی محصول')
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleEditSuccess = async () => {
    setEditingProduct(null);
    await fetchProducts();
  };
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* نوار بالایی و اکشن‌ها */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              داشبورد همگام‌سازی چندکاناله (Omnichannel Sync)
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              مدیریت لحظه‌ای محصولات، موجودی و وضعیت سینک کانال‌های فروش
            </p>
            {loading ? null : activeChannelIds.length === 0 && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 mt-2 inline-block rounded">
                هیچ کانال فعال برای انتشار یافت نشد. می توانید درخواست افزودن کانال برای پشتیبانی ارسال کنید.
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <CsvUploader onUploadSuccess={fetchProducts} />
          </div>
        </header>

        {/* مدیریت خطا */}
        {error && (
          <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex justify-between items-center">
            <span>{error}</span>
            <button
              onClick={() => fetchProducts()}
              className="underline font-semibold hover:text-red-800"
            >
              تلاش مجدد
            </button>
          </div>
        )}

        {/* محتوای اصلی: جدول محصولات */}
        <main className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-500 font-medium">
              در حال بارگذاری اطلاعات محصولات...
            </div>
          ) : (
            <ProductTable
              products={products}
              channels={channels}
              onEdit={(prod) => setEditingProduct(prod)}
              onPublish={handlePublish}
              onSyncChannel={handleSync}
              actionLoadingId={actionLoadingId}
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
          />
        )}
      </div>
   <Toaster position="top-center" richColors dir="rtl" />

    </div>
  );
}
