// Frame for every /admin page: the admin sidebar plus the same "Title /" header as the admin overview.
import { AdminNav } from '../../pages/admin/Dashboard';

export const th = 'px-5 py-3 text-left text-[12.5px] font-semibold text-gray-700 whitespace-nowrap';
export const td = 'px-5 py-3.5 align-top text-[14px] text-gray-800';
export const thead = 'border-b border-gray-900/15 bg-paper';
export const tr = 'border-b border-gray-900/10 last:border-0 hover:bg-paper/60 transition-colors';

export default function AdminPage({ title, subtitle, actions, toolbar, children, width = '' }) {
  return (
    <div className="flex min-h-screen bg-paper">
      <AdminNav />
      <div className="flex-1 min-w-0 pt-14 lg:pt-0 flex flex-col">
        <header className="px-5 md:px-8 pt-8 pb-6 border-b border-gray-900/10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-display font-light text-[2rem] sm:text-[2.5rem] leading-none tracking-[-0.03em] text-gray-900">
                {title} <span className="text-gray-400" aria-hidden="true">/</span>
              </h1>
              {subtitle && <p className="mt-2 text-[14px] text-gray-600 max-w-[70ch]">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-x-5 gap-y-2">{actions}</div>}
          </div>
          {toolbar && <div className="mt-5 space-y-3">{toolbar}</div>}
        </header>
        <main className={`flex-1 px-5 md:px-8 py-6 lg:py-8 ${width}`}>{children}</main>
      </div>
    </div>
  );
}
