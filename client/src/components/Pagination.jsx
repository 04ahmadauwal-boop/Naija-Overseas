import { ChevronLeft, ChevronRight } from 'lucide-react';

function getPages(current, total) {
  // Always show: first, last, current ± delta. Ellipsis fills gaps.
  const delta = 1; // pages each side of current
  const range = new Set([1, total]);
  for (let i = current - delta; i <= current + delta; i++) {
    if (i > 1 && i < total) range.add(i);
  }
  const sorted = [...range].sort((a, b) => a - b);

  const withEllipsis = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) withEllipsis.push('…');
    withEllipsis.push(sorted[i]);
  }
  return withEllipsis;
}

export default function Pagination({ page, pages, onPage, dark = false, activeClass }) {
  if (!pages || pages <= 1) return null;

  const items = getPages(page, pages);

  const base =
    'min-w-11 h-11 px-2 flex items-center justify-center rounded-full border transition-colors text-[15px] font-medium tabular-nums disabled:opacity-35 disabled:cursor-not-allowed';

  const inactiveCls = dark
    ? 'border-gray-700 bg-gray-900 text-gray-400 hover:bg-gray-800'
    : 'border-transparent text-gray-800 hover:border-gray-900';

  const btn = `${base} ${inactiveCls}`;

  const activeCls = activeClass ?? 'bg-gray-900 border-gray-900 text-white';

  return (
    <div className="flex items-center justify-center gap-1 flex-wrap mt-12">
      {/* Prev */}
      <button
        onClick={() => onPage(page - 1)}
        disabled={page === 1}
        className={btn}
        aria-label="Previous page"
      >
        <ChevronLeft size={15} />
      </button>

      {items.map((p, i) =>
        p === '…' ? (
          <span
            key={`e-${i}`}
            className={`w-8 h-11 flex items-center justify-center text-sm ${dark ? 'text-gray-600' : 'text-gray-400'}`}
          >
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onPage(p)}
            className={`${base} ${p === page ? activeCls : inactiveCls}`}
            aria-label={`Page ${p}`}
            aria-current={p === page ? 'page' : undefined}
          >
            {p}
          </button>
        )
      )}

      {/* Next */}
      <button
        onClick={() => onPage(page + 1)}
        disabled={page === pages}
        className={btn}
        aria-label="Next page"
      >
        <ChevronRight size={15} />
      </button>
    </div>
  );
}
