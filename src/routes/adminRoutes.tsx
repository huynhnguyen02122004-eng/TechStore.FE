import { Suspense } from 'react';
import { Route } from 'react-router-dom';
import {
  BrandManagementPage,
  CategoryManagementPage,
  ChatManagementPage,
  DashboardPage,
  InventoryManagementPage,
  InventoryTransactionPage,
  OrderManagementPage,
  PaymentManagementPage,
  ProductManagementPage,
  VariantSpecificationManagementPage,
  ShipmentManagementPage,
  UserManagementPage,
  SupplierManagementPage,
  GoodsReceiptManagementPage,
  GoodsReceiptFormPage,
  GoodsReceiptDetailPage,
  ReturnManagementPage,
  ReturnManagementDetailPage,
} from './AdminPageChunks';

const adminLoadingFallback = (
  <main className="min-h-[60vh] bg-[#f5f7fb]" aria-label="Đang tải màn hình quản trị" />
);

export const adminRoutes = (
  <>
    <Route path="/admin/returns" element={<Suspense fallback={adminLoadingFallback}><ReturnManagementPage /></Suspense>} />
    <Route path="/admin/chat" element={<Suspense fallback={adminLoadingFallback}><ChatManagementPage /></Suspense>} />
    <Route path="/admin/returns/:id" element={<Suspense fallback={adminLoadingFallback}><ReturnManagementDetailPage /></Suspense>} />
    <Route path="/admin/suppliers" element={<Suspense fallback={adminLoadingFallback}><SupplierManagementPage /></Suspense>} />
    <Route path="/admin/goods-receipts" element={<Suspense fallback={adminLoadingFallback}><GoodsReceiptManagementPage /></Suspense>} />
    <Route path="/admin/goods-receipts/create" element={<Suspense fallback={adminLoadingFallback}><GoodsReceiptFormPage /></Suspense>} />
    <Route path="/admin/goods-receipts/:id" element={<Suspense fallback={adminLoadingFallback}><GoodsReceiptDetailPage /></Suspense>} />
    <Route path="/admin/goods-receipts/:id/edit" element={<Suspense fallback={adminLoadingFallback}><GoodsReceiptFormPage /></Suspense>} />
    <Route path="/admin" element={<Suspense fallback={adminLoadingFallback}><DashboardPage /></Suspense>} />
    <Route path="/admin/dashboard" element={<Suspense fallback={adminLoadingFallback}><DashboardPage /></Suspense>} />
    <Route path="/admin/users" element={<Suspense fallback={adminLoadingFallback}><UserManagementPage /></Suspense>} />
    <Route path="/admin/categories" element={<Suspense fallback={adminLoadingFallback}><CategoryManagementPage /></Suspense>} />
    <Route path="/admin/brands" element={<Suspense fallback={adminLoadingFallback}><BrandManagementPage /></Suspense>} />
    <Route path="/admin/products" element={<Suspense fallback={adminLoadingFallback}><ProductManagementPage /></Suspense>} />
    <Route path="/admin/variant-specifications" element={<Suspense fallback={adminLoadingFallback}><VariantSpecificationManagementPage /></Suspense>} />
    <Route path="/admin/orders/:id" element={<Suspense fallback={adminLoadingFallback}><OrderManagementPage /></Suspense>} />
    <Route path="/admin/orders" element={<Suspense fallback={adminLoadingFallback}><OrderManagementPage /></Suspense>} />
    <Route path="/admin/payments" element={<Suspense fallback={adminLoadingFallback}><PaymentManagementPage /></Suspense>} />
    <Route path="/admin/shipments" element={<Suspense fallback={adminLoadingFallback}><ShipmentManagementPage /></Suspense>} />
    <Route path="/admin/inventory" element={<Suspense fallback={adminLoadingFallback}><InventoryManagementPage /></Suspense>} />
    <Route path="/admin/inventory/transactions" element={<Suspense fallback={adminLoadingFallback}><InventoryTransactionPage /></Suspense>} />
  </>
);
