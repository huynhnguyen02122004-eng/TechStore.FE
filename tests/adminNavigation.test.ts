import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { UserProfile } from '../src/shared/api/dto/auth.dto.ts';
import { filterMenuGroups, getAdminRole, normalizeRoles } from '../src/shared/layouts/adminNavigation.ts';

const profile = (roles: string[]): UserProfile => ({ id: 'account', email: 'user@example.com', fullName: 'Test', roles });
const paths = (role: Parameters<typeof filterMenuGroups>[0]) => filterMenuGroups(role).flatMap(group => group.items.map(item => item.to));

test('admin role resolution preserves normalized names and existing precedence', () => {
  assert.deepEqual(normalizeRoles(profile([' warehouse-staff ', ' shipper '])), ['WAREHOUSE_STAFF', 'SHIPPER']);
  assert.equal(getAdminRole(null), null);
  assert.equal(getAdminRole(profile(['CUSTOMER'])), null);
  assert.equal(getAdminRole(profile(['SHIPPER', 'WAREHOUSE_STAFF'])), 'WAREHOUSE_STAFF');
  assert.equal(getAdminRole(profile(['WAREHOUSE_STAFF', 'ADMIN'])), 'ADMIN');
  assert.equal(getAdminRole(profile(['ADMIN', 'OWNER'])), 'OWNER');
});

test('warehouse and shipper menus preserve their existing permitted destinations', () => {
  assert.deepEqual(paths('SHIPPER'), ['/admin/shipments']);
  assert.deepEqual(new Set(paths('WAREHOUSE_STAFF')), new Set([
    '/admin/products', '/admin/variant-specifications', '/admin/suppliers', '/admin/goods-receipts',
    '/admin/orders', '/admin/chat', '/admin/returns', '/admin/shipments',
    '/admin/inventory', '/admin/inventory/transactions',
  ]));
  assert.deepEqual(paths(null), []);
});

test('restricted menus do not mutate management menu items or their labels', () => {
  const original = filterMenuGroups('OWNER').map(group => ({ ...group, items: group.items.map(item => ({ ...item })) }));
  const warehouse = filterMenuGroups('WAREHOUSE_STAFF').flatMap(group => group.items);
  assert.equal(warehouse.find(item => item.to === '/admin/products')?.label, 'Tra cứu sản phẩm');
  assert.equal(warehouse.find(item => item.to === '/admin/variant-specifications')?.label, 'Tra cứu cấu hình');
  assert.deepEqual(filterMenuGroups('OWNER'), original);
  assert.deepEqual(paths('ADMIN'), paths('OWNER'));
});
