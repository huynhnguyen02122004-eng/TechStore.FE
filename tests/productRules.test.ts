import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEmptyVariant, emptyProduct, flattenCategories, productPayload, sortProductImages, validateProduct, validateProductImage, validateVariant } from '../src/features/admin/catalog/products/productForm.ts';
import { applyProductStatus, productQueryKeys } from '../src/features/admin/catalog/products/productQueryKeys.ts';
import type { ProductResponse } from '../src/shared/api/dto/catalog.dto.ts';

test('product validation and payload preserve required fields, limits and trimming', () => {
  const valid = { ...emptyProduct, name: '  Phone  ', categoryId: 'category', brandId: 'brand', description: '  description  ' };
  assert.equal(validateProduct(valid), null);
  assert.equal(productPayload(valid).name, 'Phone');
  assert.equal(productPayload(valid).description, 'description');
  for (const invalid of [{ name: '  ' }, { name: 'x'.repeat(251) }, { categoryId: '' }, { brandId: '' }, { warrantyMonths: -1 }, { warrantyMonths: 1.5 }]) {
    assert.ok(validateProduct({ ...valid, ...invalid }));
  }
  assert.equal(productPayload({ ...valid, description: ' ' }).description, undefined);
});

test('variant validation accepts zero dimensions and decimal centimeters but requires integral grams', () => {
  const valid = { ...createEmptyVariant('product'), sku: 'SKU', variantName: '256GB', lengthCm: 1.5 };
  assert.equal(validateVariant(valid), null);
  for (const invalid of [{ sku: '' }, { variantName: '  ' }, { price: NaN }, { price: -1 }, { weightGrams: 1.5 }, { widthCm: -1 }, { heightCm: Infinity }]) {
    assert.ok(validateVariant({ ...valid, ...invalid }));
  }
});

test('image checks keep the existing extension, MIME and 5MB rules', () => {
  assert.equal(validateProductImage({ name: 'PHOTO.JPEG', type: 'image/jpeg', size: 5 * 1024 * 1024 }), null);
  assert.equal(validateProductImage({ name: 'photo.webp', type: '', size: 1 }), null);
  for (const invalid of [{ name: 'file.svg', type: 'image/svg+xml', size: 1 }, { name: 'file.jpg', type: 'text/html', size: 1 }, { name: 'file.png', type: 'image/png', size: 5 * 1024 * 1024 + 1 }]) {
    assert.ok(validateProductImage(invalid));
  }
});

test('category flattening preserves explicit parents and inherits missing parents without mutating input', () => {
  const categories = [{ id: 'root', name: 'Root', children: [{ id: 'child', name: 'Child', children: [{ id: 'leaf', name: 'Leaf' }] }] }];
  assert.deepEqual(flattenCategories(categories).map(({ id, parentId }) => [id, parentId]), [['root', null], ['child', 'root'], ['leaf', 'child']]);
  assert.equal('parentId' in categories[0], false);
});

test('images prefer primary then explicit sort/display order without mutating input', () => {
  const images = [{ imageUrl: 'later', sortOrder: 10 }, { imageUrl: 'primary', isPrimary: true, sortOrder: 99 }, { imageUrl: 'first', displayOrder: 1 }];
  assert.deepEqual(sortProductImages(images).map((item) => item.imageUrl), ['primary', 'first', 'later']);
  assert.equal(images[0].imageUrl, 'later');
});

test('all product query keys isolate accounts and product lists include every filter', () => {
  const filters = { pageIndex: 1, searchTerm: 'phone', statusFilter: 'ACTIVE' as const };
  assert.notDeepEqual(productQueryKeys.list('a', filters), productQueryKeys.list('b', filters));
  assert.notDeepEqual(productQueryKeys.list('a', filters), productQueryKeys.list('a', { ...filters, statusFilter: 'INACTIVE' }));
  assert.deepEqual(productQueryKeys.list('a', filters).slice(0, 3), productQueryKeys.lists('a'));
  for (const build of [productQueryKeys.resources, (id: string) => productQueryKeys.variants(id, 'product'), (id: string) => productQueryKeys.images(id, 'product')]) {
    assert.notDeepEqual(build('a'), build('b'));
  }
});

test('optimistic product status updates adjust filtered counts and leave unrelated rows intact', () => {
  const product = { id: 'product', status: 'ACTIVE' } as ProductResponse;
  const data = { items: [product], totalCount: 1, totalPages: 1 };
  const hidden = applyProductStatus(data, product.id, 'INACTIVE', 'ACTIVE');
  assert.equal(hidden.totalCount, 0);
  assert.deepEqual(hidden.items, []);
  const all = applyProductStatus(data, product.id, 'INACTIVE', 'ALL');
  assert.equal(all.items[0].status, 'INACTIVE');
  assert.equal(all.totalCount, 1);
  assert.equal(data.items[0].status, 'ACTIVE');
  assert.equal(applyProductStatus(data, 'another-product', 'INACTIVE', 'ALL'), data);
});
