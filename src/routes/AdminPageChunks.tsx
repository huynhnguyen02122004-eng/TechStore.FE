import { lazy } from 'react';

export const ReturnManagementPage = lazy(() =>
  import('../features/admin/returns/ReturnManagementPage').then(({ ReturnManagementPage: page }) => ({ default: page })),
);
export const ReturnManagementDetailPage = lazy(() =>
  import('../features/admin/returns/ReturnManagementDetailPage').then(({ ReturnManagementDetailPage: page }) => ({ default: page })),
);

export const SupplierManagementPage = lazy(() =>
  import('../features/admin/suppliers/SupplierManagementPage').then(({ SupplierManagementPage: page }) => ({ default: page })),
);
export const GoodsReceiptManagementPage = lazy(() =>
  import('../features/admin/goods-receipts/GoodsReceiptManagementPage').then(({ GoodsReceiptManagementPage: page }) => ({ default: page })),
);
export const GoodsReceiptFormPage = lazy(() =>
  import('../features/admin/goods-receipts/GoodsReceiptFormPage').then(({ GoodsReceiptFormPage: page }) => ({ default: page })),
);
export const GoodsReceiptDetailPage = lazy(() =>
  import('../features/admin/goods-receipts/GoodsReceiptDetailPage').then(({ GoodsReceiptDetailPage: page }) => ({ default: page })),
);

export const DashboardPage = lazy(() =>
  import('../features/admin/DashboardPage').then(({ DashboardPage: page }) => ({ default: page })),
);
export const ChatManagementPage = lazy(() =>
  import('../features/admin/chat/ChatManagementPage').then(({ ChatManagementPage: page }) => ({ default: page })),
);
export const UserManagementPage = lazy(() =>
  import('../features/admin/users/UserManagementPage').then(({ UserManagementPage: page }) => ({ default: page })),
);
export const CategoryManagementPage = lazy(() =>
  import('../features/admin/catalog/CategoryManagementPage').then(({ CategoryManagementPage: page }) => ({ default: page })),
);
export const BrandManagementPage = lazy(() =>
  import('../features/admin/catalog/BrandManagementPage').then(({ BrandManagementPage: page }) => ({ default: page })),
);
export const ProductManagementPage = lazy(() =>
  import('../features/admin/catalog/ProductManagementPage').then(({ ProductManagementPage: page }) => ({ default: page })),
);
export const VariantSpecificationManagementPage = lazy(() =>
  import('../features/admin/catalog/VariantSpecificationManagementPage').then(({ VariantSpecificationManagementPage: page }) => ({ default: page })),
);
export const OrderManagementPage = lazy(() =>
  import('../features/admin/orders/OrderManagementPage').then(({ OrderManagementPage: page }) => ({ default: page })),
);
export const PaymentManagementPage = lazy(() =>
  import('../features/admin/payments/PaymentManagementPage').then(({ PaymentManagementPage: page }) => ({ default: page })),
);
export const ShipmentManagementPage = lazy(() =>
  import('../features/admin/shipments/ShipmentManagementPage').then(({ ShipmentManagementPage: page }) => ({ default: page })),
);
export const InventoryManagementPage = lazy(() =>
  import('../features/admin/inventory/InventoryManagementPage').then(({ InventoryManagementPage: page }) => ({ default: page })),
);
export const InventoryTransactionPage = lazy(() =>
  import('../features/admin/inventory/InventoryTransactionPage').then(({ InventoryTransactionPage: page }) => ({ default: page })),
);
