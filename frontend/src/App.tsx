  import './App.css'
  import { useState, useEffect, useCallback } from 'react';
  import type { Product, ProductUpdateInput } from '@/types';
  import { getProducts, retrySync, publishAllChannels, updateProduct } from '@/api/products';
  import { ProductTable } from '@/features/products/components/ProductTable';
  import { EditProductModal } from '@/features/products/components/EditProductModal';
  import { CsvUploader } from '@/features/products/components/CsvUploader';

  export default function App() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

    const fetchProducts = useCallback(async () => {
      try {
        setError(null);
        const data = await getProducts();
        setProducts(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'خطا در دریافت لیست محصولات');
      } finally {
        setLoading(false);
      }
    }, []);

    useEffect(() => {
      let ignore = false;
      getProducts()
        .then((data) => {
          if (!ignore) {
            setProducts(data);
            setError(null);
          }
        })
        .catch((err) => {
          if (!ignore) {
            setError(err instanceof Error ? err.message : 'خطا در دریافت لیست محصولات');
          }
        })
        .finally(() => {
          if (!ignore) {
            setLoading(false);
          }
        });

      return () => {
        ignore = true;
      };
    }, []);

    const handlePublish = async (productId: number) => {
      setActionLoadingId(productId);
      try {
        // انتشار همزمان در همه کانال‌ها (اسکیما بک‌اند: channel_ids)
        await publishAllChannels(productId);
        await fetchProducts();
      } catch (err) {
        alert(err instanceof Error ? err.message : 'خطا در انتشار محصول در کانال‌ها');
      } finally {
        setActionLoadingId(null);
      }
    };

    const handleRetry = async (productId: number, channel: 'marketplace' | 'messenger') => {
      setActionLoadingId(productId);
      try {
        // تلاش مجدد = انتشار مجدد کانال موردنظر
        await retrySync(productId, channel);
        await fetchProducts();
      } catch (err) {
        alert(err instanceof Error ? err.message : 'خطا در همگام‌سازی مجدد');
      } finally {
        setActionLoadingId(null);
      }
    };

    const handleEditSubmit = async (productId: number, data: ProductUpdateInput) => {
      setActionLoadingId(productId);
      try {
        await updateProduct(productId, data);
        await fetchProducts();
      } catch (err) {
        alert(err instanceof Error ? err.message : 'خطا در بروزرسانی محصول');
      } finally {
        setActionLoadingId(null);
      }
    };

    const handleEditSuccess = () => {
      setEditingProduct(null);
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
                onClick={fetchProducts} 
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
                onEdit={(prod) => setEditingProduct(prod)}
                onPublish={handlePublish}
                onRetryChannel={handleRetry}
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
      </div>
    );
  }
