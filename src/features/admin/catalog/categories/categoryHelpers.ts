import axios from 'axios';
import type { CategoryMutation, CategoryResponse } from '../../../../shared/api/endpoints/catalogApi';

export interface CategoryRow {
  category: CategoryResponse;
  depth: number;
  childCount: number;
}

export type CategoryFormData = Omit<CategoryMutation, 'sortOrder'>;

export const emptyCategory: CategoryFormData = {
  name: '',
  parentId: null,
  status: 'ACTIVE',
};

export const flattenCategoryResponse = (categories: CategoryResponse[]) => {
  const flattened = new Map<string, CategoryResponse>();
  const visit = (items: CategoryResponse[], parentId?: string | null) => {
    items.forEach((item) => {
      const { children, ...category } = item;
      flattened.set(item.id, {
        ...category,
        parentId: item.parentId ?? parentId ?? null,
      });
      if (children?.length) visit(children, item.id);
    });
  };
  visit(categories);
  return [...flattened.values()];
};

export const buildCategoryRows = (categories: CategoryResponse[]): CategoryRow[] => {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const childrenByParent = new Map<string, CategoryResponse[]>();
  categories.forEach((category) => {
    if (!category.parentId || !byId.has(category.parentId)) return;
    const children = childrenByParent.get(category.parentId) ?? [];
    children.push(category);
    childrenByParent.set(category.parentId, children);
  });

  const rows: CategoryRow[] = [];
  const visited = new Set<string>();
  const visit = (category: CategoryResponse, depth: number) => {
    if (visited.has(category.id)) return;
    visited.add(category.id);
    const children = childrenByParent.get(category.id) ?? [];
    rows.push({ category, depth, childCount: children.length });
    children.forEach((child) => visit(child, depth + 1));
  };

  categories
    .filter((category) => !category.parentId || !byId.has(category.parentId))
    .forEach((category) => visit(category, 0));
  categories.forEach((category) => visit(category, 0));
  return rows;
};

export const getDescendantIds = (categories: CategoryResponse[], categoryId: string): Set<string> => {
  const descendants = new Set<string>();
  const pending = [categoryId];
  while (pending.length > 0) {
    const parentId = pending.pop();
    categories.forEach((category) => {
      if (category.parentId === parentId && !descendants.has(category.id)) {
        descendants.add(category.id);
        pending.push(category.id);
      }
    });
  }
  return descendants;
};

export const getApiError = (error: unknown) => {
  if (axios.isAxiosError<{ detail?: string; message?: string; errors?: Record<string, string[]> }>(error)) {
    return error.response?.data?.detail || Object.values(error.response?.data?.errors ?? {}).flat().join(' ') || error.response?.data?.message || 'Yêu cầu chưa hoàn tất. Vui lòng thử lại.';
  }
  return error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ.';
};
