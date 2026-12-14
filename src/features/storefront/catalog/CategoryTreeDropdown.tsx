import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { categoryPath, findCategoryPath, type CategoryNode } from './categoryTree';
import { useCategoryTree } from './useCategoryTree';

interface CategoryTreeDropdownProps {
  compactTrigger?: boolean;
}

function CategoryMenuSkeleton() {
  return (
    <div className="space-y-2 p-3" role="status" aria-label="Đang tải danh mục">
      {[0, 1, 2, 3, 4].map((item) => (
        <div key={item} className="h-10 animate-pulse rounded-lg bg-slate-100" />
      ))}
    </div>
  );
}

export function CategoryTreeItems({
  categories,
  expandedIds,
  selectedId,
  onToggle,
  onSelect,
  idPrefix,
  depth = 0,
}: {
  categories: CategoryNode[];
  expandedIds: Set<string>;
  selectedId: string;
  onToggle: (id: string) => void;
  onSelect: (category: CategoryNode) => void;
  idPrefix: string;
  depth?: number;
}) {
  return (
    <ul className={depth ? 'ml-3 border-l border-slate-200 pl-2' : 'space-y-1'}>
      {categories.map((category) => {
        const hasChildren = category.children.length > 0;
        const isExpanded = expandedIds.has(category.id);
        const childListId = `${idPrefix}-${depth}-${category.id}`;

        return (
          <li key={category.id}>
            <div className="flex min-h-11 items-center gap-1">
              <button
                type="button"
                onClick={() => onSelect(category)}
                aria-pressed={selectedId === category.id}
                className={`min-h-10 min-w-0 flex-1 truncate rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  selectedId === category.id
                    ? 'bg-blue-50 font-bold text-blue-700'
                    : 'text-slate-700'
                }`}
              >
                {category.name}
              </button>
              {hasChildren && (
                <button
                  type="button"
                  onClick={() => onToggle(category.id)}
                  aria-label={`${isExpanded ? 'Thu gọn' : 'Mở rộng'} ${category.name}`}
                  aria-expanded={isExpanded}
                  aria-controls={childListId}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
            {hasChildren && (
              <div id={childListId} hidden={!isExpanded}>
                <CategoryTreeItems
                  categories={category.children}
                  expandedIds={expandedIds}
                  selectedId={selectedId}
                  onToggle={onToggle}
                  onSelect={onSelect}
                  idPrefix={idPrefix}
                  depth={depth + 1}
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function CategoryTreePicker({
  categories,
  selectedId,
  onSelect,
  idPrefix,
}: {
  categories: CategoryNode[];
  selectedId: string;
  onSelect: (category: CategoryNode) => void;
  idPrefix: string;
}) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const path = findCategoryPath(categories, selectedId);
    return new Set(path?.slice(0, -1).map(({ id }) => id) ?? []);
  });
  const toggleExpanded = (id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <CategoryTreeItems
      categories={categories}
      expandedIds={expandedIds}
      selectedId={selectedId}
      onToggle={toggleExpanded}
      onSelect={onSelect}
      idPrefix={idPrefix}
    />
  );
}

export function CategoryTreeDropdown({ compactTrigger = false }: CategoryTreeDropdownProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const mobilePanelRef = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const { categories, isLoading, error, retry } = useCategoryTree();
  const selectedId = searchParams.get('categoryId') ?? '';

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !window.matchMedia('(max-width: 767px)').matches) return;
    const panel = mobilePanelRef.current;
    const getFocusable = () => Array.from(
      panel?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [],
    ).filter((element) => element.getClientRects().length > 0);
    getFocusable()[0]?.focus();

    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', trapFocus);
    return () => document.removeEventListener('keydown', trapFocus);
  }, [isOpen]);

  const selectCategory = (category?: CategoryNode) => {
    navigate(categoryPath(category, searchParams));
    setIsOpen(false);
  };

  const renderMenuContent = (idPrefix: string) => isLoading ? (
    <CategoryMenuSkeleton />
  ) : error ? (
    <div className="p-4 text-sm text-slate-600">
      <p>{error}</p>
      <button
        type="button"
        onClick={retry}
        className="mt-2 min-h-10 font-semibold text-blue-700 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        Thử tải lại
      </button>
    </div>
  ) : categories.length === 0 ? (
    <p className="p-4 text-sm text-slate-500">Chưa có danh mục sản phẩm.</p>
  ) : (
    <>
      <button
        type="button"
        onClick={() => selectCategory()}
        aria-pressed={!selectedId}
        className={`mb-1 flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm font-semibold hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
          !selectedId ? 'bg-blue-50 text-blue-700' : 'text-slate-700'
        }`}
      >
        Tất cả sản phẩm
      </button>
      <CategoryTreePicker
        key={selectedId}
        categories={categories}
        selectedId={selectedId}
        onSelect={selectCategory}
        idPrefix={idPrefix}
      />
    </>
  );

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-label={compactTrigger ? 'Danh mục sản phẩm' : undefined}
        aria-expanded={isOpen}
        className={compactTrigger
          ? 'flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#1556bd] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300'
          : 'flex h-10 items-center gap-2 whitespace-nowrap rounded-lg px-2 font-semibold text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'}
      >
        <Menu className={compactTrigger ? 'h-5 w-5' : 'h-4 w-4'} aria-hidden="true" />
        {!compactTrigger && <span>Danh mục sản phẩm</span>}
        {!compactTrigger && (
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        )}
      </button>

      {isOpen && (
        <>
          <div className="category-menu-enter absolute left-0 top-full z-[60] mt-2 hidden max-h-[min(75vh,42rem)] w-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10 md:block">
            {renderMenuContent('desktop-category-menu')}
          </div>
          <div
            className="fixed inset-0 z-[80] bg-slate-950/40 md:hidden"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setIsOpen(false);
                triggerRef.current?.focus();
              }
            }}
          >
            <section
              ref={mobilePanelRef}
              role="dialog"
              aria-modal="true"
              aria-label="Danh mục sản phẩm"
              className="category-menu-enter absolute inset-y-0 left-0 flex w-[min(88vw,22rem)] flex-col bg-white shadow-2xl"
            >
              <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-4">
                <h2 className="text-sm font-bold text-slate-900">Danh mục sản phẩm</h2>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    triggerRef.current?.focus();
                  }}
                  aria-label="Đóng danh mục"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </header>
              <div className="min-h-0 flex-1 overflow-y-auto p-4">{renderMenuContent('mobile-category-menu')}</div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
