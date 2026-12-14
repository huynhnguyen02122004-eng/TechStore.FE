import {
  Building2,
  Boxes,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  MessageSquare,
  Package,
  PackagePlus,
  ReceiptText,
  RotateCcw,
  Tags,
  Ruler,
  Truck,
  Users,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import type { UserProfile } from '../api/dto/auth.dto';

export type AdminRole = 'OWNER' | 'ADMIN' | 'WAREHOUSE_STAFF' | 'SHIPPER';

export interface AdminMenuItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export interface AdminMenuGroup {
  label: string;
  items: AdminMenuItem[];
}

export const warehouseAllowedPaths = new Set([
  '/admin/inventory',
  '/admin/inventory/transactions',
  '/admin/products',
  '/admin/orders',
  '/admin/chat',
  '/admin/variant-specifications',
  '/admin/shipments',
  '/admin/returns',
  '/admin/suppliers',
  '/admin/goods-receipts',
]);

export const shipperAllowedPaths = new Set(['/admin/shipments']);

export const menuGroups: AdminMenuGroup[] = [
  {
    label: 'Hệ thống',
    items: [
      { to: '/admin/users', label: 'Quản lý người dùng', icon: Users },
    ],
  },
  {
    label: 'Tổng quan',
    items: [
      { to: '/admin', label: 'Bảng tổng quan', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Hàng hóa',
    items: [
      { to: '/admin/categories', label: 'Quản lý danh mục', icon: FolderTree },
      { to: '/admin/brands', label: 'Quản lý thương hiệu', icon: Tags },
      { to: '/admin/products', label: 'Quản lý sản phẩm', icon: Package },
      { to: '/admin/variant-specifications', label: 'Thông số biến thể', icon: Ruler },
    ],
  },
  {
    label: 'Chăm sóc khách hàng',
    items: [
      { to: '/admin/chat', label: 'Chat tư vấn', icon: MessageSquare },
    ],
  },
  {
    label: 'Bán hàng',
    items: [
      { to: '/admin/orders', label: 'Quản lý đơn hàng', icon: ReceiptText },
      { to: '/admin/returns', label: 'Trả hàng', icon: RotateCcw },
      { to: '/admin/payments', label: 'Thanh toán', icon: CreditCard },
      { to: '/admin/shipments', label: 'Vận đơn', icon: Truck },
    ],
  },
  {
    label: 'Kho vận',
    items: [
      { to: '/admin/suppliers', label: 'Nhà cung cấp', icon: Building2 },
      { to: '/admin/goods-receipts', label: 'Phiếu nhập kho', icon: PackagePlus },
      { to: '/admin/inventory', label: 'Quản lý tồn kho', icon: Warehouse },
      { to: '/admin/inventory/transactions', label: 'Lịch sử & Giữ hàng', icon: Boxes },
    ],
  },
];

export const breadcrumbLabels: Record<string, string> = {
  admin: 'Quản trị',
  dashboard: 'Bảng tổng quan',
  chat: 'Chat tư vấn',
  categories: 'Danh mục',
  brands: 'Thương hiệu',
  products: 'Sản phẩm',
  'variant-specifications': 'Thông số biến thể',
  orders: 'Đơn hàng',
  returns: 'Trả hàng',
  payments: 'Thanh toán',
  shipments: 'Vận đơn',
  inventory: 'Tồn kho',
  suppliers: 'Nhà cung cấp',
  'goods-receipts': 'Phiếu nhập kho',
  create: 'Tạo mới',
  edit: 'Chỉnh sửa',
  transactions: 'Lịch sử & Giữ hàng',
};

export function normalizeRoles(profile: UserProfile | null): string[] {
  return (profile?.roles ?? []).map((role) => role.trim().toUpperCase().replace(/[\s-]+/g, '_'));
}

export function getAdminRole(profile: UserProfile | null): AdminRole | null {
  const roles = normalizeRoles(profile);
  if (roles.includes('OWNER')) return 'OWNER';
  if (roles.includes('ADMIN')) return 'ADMIN';
  if (roles.includes('WAREHOUSE_STAFF')) return 'WAREHOUSE_STAFF';
  if (roles.includes('SHIPPER')) return 'SHIPPER';
  return null;
}

export function filterMenuGroups(role: AdminRole | null): AdminMenuGroup[] {
  if (role === 'SHIPPER') {
    return menuGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => shipperAllowedPaths.has(item.to)),
      }))
      .filter((group) => group.items.length > 0);
  }
  if (role === 'WAREHOUSE_STAFF') {
    return menuGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => warehouseAllowedPaths.has(item.to)).map((item) => ({
          ...item,
          label: item.to === '/admin/products' ? 'Tra cứu sản phẩm'
            : item.to === '/admin/variant-specifications' ? 'Tra cứu cấu hình' : item.label,
        })),
      }))
      .filter((group) => group.items.length > 0);
  }
  return role === 'OWNER' || role === 'ADMIN' ? menuGroups : [];
}

export function roleLabel(role: AdminRole | null): string {
  if (role === 'OWNER') return 'OWNER';
  if (role === 'ADMIN') return 'ADMIN';
  if (role === 'WAREHOUSE_STAFF') return 'WAREHOUSE_STAFF';
  if (role === 'SHIPPER') return 'SHIPPER';
  return 'Không có quyền quản trị';
}
