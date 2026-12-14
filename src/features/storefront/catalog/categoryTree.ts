import type { CategoryTreeNode } from '../../../shared/api/dto/catalog.dto';

export type CategoryNode = CategoryTreeNode;

export function findCategoryPath(
  categories: CategoryNode[],
  categoryId: string,
): CategoryNode[] | null {
  for (const category of categories) {
    if (category.id === categoryId) return [category];
    const childPath = findCategoryPath(category.children, categoryId);
    if (childPath) return [category, ...childPath];
  }
  return null;
}

export function categoryPath(
  category: Pick<CategoryNode, 'id' | 'slug'> | undefined,
  currentParams: URLSearchParams,
): string {
  const params = new URLSearchParams(currentParams);
  params.delete('pageNumber');
  if (category) params.set('categoryId', category.id);
  else params.delete('categoryId');
  const query = params.toString();
  return category
    ? `/category/${encodeURIComponent(category.slug)}${query ? `?${query}` : ''}`
    : `/${query ? `?${query}` : ''}`;
}
