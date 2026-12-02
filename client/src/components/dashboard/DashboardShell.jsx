// One shell for every signed-in area (tutor, student, parent, school owner, learning hub).
// Sidebar: brand, grouped navigation, account block. Mobile: top bar + drawer (+ optional bottom tabs).
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Menu, X, ArrowUpRight } from 'lucide-react';
import { LogoMark } from '../Logo';
import ThemeToggle from '../ThemeToggle';

const initialsOf = (name = '') => name.trim().split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase() || '·';

function NavItem({ item, active, onSelect }) {
  const { label, icon: Icon, badge, to, href, onClick, id, external } = item;
  const cls = `group relative flex items-center gap-3 w-full min-h-10 pl-3 pr-2.5 text-[14px] text-left transition-colors ${
    active
      ? 'bg-white/[0.08] text-white font-semibold before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:bg-yellow-400'
      : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
  }`;
  const inner = (
    <>
      {Icon && <Icon size={16} className={`shrink-0 ${active ? 'text-yellow-400' : 'text-white/50 group-hover:text-white/80'}`} aria-hidden="true" />}
      <span className="flex-1 truncate">{label}</span>
      {badge ? (
        <span className="min-w-5 h-5 px-1.5 rounded-full bg-yellow-400 text-gray-950 text-[11px] font-semibold flex items-center justify-center tabular-nums">
          {badge > 99 ? '99+' : badge}<span className="sr-only"> new</span>
        </span>
      ) : null}
      {(external || href) && <ArrowUpRight size={13} className="text-white/35 group-hover:text-white/70" aria-hidden="true" />}
    </>
  );
  if (to) return <Link to={to} className={cls} aria-current={active ? 'page' : undefined} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>{inner}</Link>;
  if (href) return <a href={href} className={cls} target="_blank" rel="noreferrer">{inner}</a>;
  return (
    <button type="button" className={cls} aria-current={active ? 'page' : undefined}
      onClick={() => (onClick ? onClick() : onSelect?.(id))}>
      {inner}
    </button>
  );
}

export function SidebarBody({ portal, sections, activeId, onSelect, user, onLogout, onNavigate }) {
  const select = (id) => { onSelect?.(id); onNavigate?.(); };
  return (
    <div className="flex flex-col h-full bg-gray-950 text-white">
      <Link to="/" className="flex items-center gap-3 px-5 h-[4.5rem] shrink-0 border-b border-white/10" aria-label="Education Naija & Overseas, home">
        <LogoMark className="w-9 h-9" />
        <span className="min-w-0">
          <span className="block font-display text-[1.05rem] leading-tight text-white">Naija <span className="italic">&amp;</span> Overseas</span>
          <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-yellow-400">{portal}</span>
        </span>
      </Link>

      <nav aria-label={`${portal} navigation`} className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {sections.filter((s) => s.items?.length).map((section, si) => (
          <div key={section.label || si}>
            {section.label && (
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">{section.label}</p>
            )}
            <ul className="space-y-px">
              {section.items.map((item) => (
                <li key={item.id || item.label}>
                  <NavItem item={item} active={!!item.id && item.id === activeId} onSelect={select} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-full bg-white/10 text-white text-[13px] font-semibold flex items-center justify-center shrink-0" aria-hidden="true">
            {initialsOf(user?.name)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] text-white truncate">{user?.name || 'Your account'}</span>
            {user?.email && <span className="block text-[12px] text-white/50 truncate">{user.email}</span>}
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <ThemeToggle tone="onDark" className="min-h-10 text-[13px]" />
          <button type="button" onClick={onLogout}
            className="inline-flex items-center gap-1.5 min-h-10 px-1 text-[13px] text-white/70 hover:text-white underline-offset-4 hover:underline">
            <LogOut size={14} aria-hidden="true" /> Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardShell({
  portal, sections, activeId, onSelect, user, onLogout,
  title, subtitle, actions, bottomTabs, banner, children, wide = false,
}) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef(null);
  const menuRef = useRef(null);

  // Drawer: Esc closes, body does not scroll behind it, focus goes in and comes back.
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const trigger = menuRef.current;
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); trigger?.focus(); };
  }, [open]);

  const select = (id) => { onSelect?.(id); window.scrollTo({ top: 0 }); };

  return (
    <div className="min-h-screen bg-paper">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-30 w-64">
        <SidebarBody portal={portal} sections={sections} activeId={activeId} onSelect={select} user={user} onLogout={onLogout} />
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden sticky top-0 z-40 h-14 bg-gray-950 text-white flex items-center gap-2 px-2 border-b border-white/10">
        <button ref={menuRef} type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}
          className="w-11 h-11 flex items-center justify-center">
          <Menu size={20} />
        </button>
        <span className="flex-1 min-w-0">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-yellow-400 leading-none">{portal}</span>
          <span className="block mt-0.5 text-[15px] font-semibold truncate leading-tight">{title}</span>
        </span>
        <span className="w-9 h-9 mr-1 rounded-full bg-white/10 text-[12px] font-semibold flex items-center justify-center" aria-hidden="true">
          {initialsOf(user?.name)}
        </span>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${portal} menu`}>
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[86vw] shadow-2xl">
            <SidebarBody portal={portal} sections={sections} activeId={activeId} onSelect={select} user={user} onLogout={onLogout} onNavigate={() => setOpen(false)} />
            <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label="Close menu"
              className="absolute top-3.5 right-2 w-11 h-11 flex items-center justify-center text-white/70 hover:text-white">
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Main */}
      <div className="lg:pl-64 min-w-0">
        <header className="px-5 md:px-8 pt-6 lg:pt-8 pb-5 lg:pb-6 border-b border-gray-900/10">
          <div className={`${wide ? '' : 'max-w-7xl'} flex flex-wrap items-end justify-between gap-4`}>
            <div className="min-w-0">
              <h1 className="font-display font-light text-[1.9rem] sm:text-[2.4rem] leading-none tracking-[-0.03em] text-gray-900">
                {title} <span className="text-gray-400" aria-hidden="true">/</span>
              </h1>
              {subtitle && <p className="mt-2 text-[14px] text-gray-600">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-x-5 gap-y-2">{actions}</div>}
          </div>
        </header>
        <main className={`px-5 md:px-8 py-6 lg:py-8 ${bottomTabs?.length ? 'pb-28 lg:pb-10' : 'pb-12'}`}>
          <div className={wide ? '' : 'max-w-7xl'}>
            {banner}
            {children}
          </div>
        </main>
      </div>

      {/* Mobile bottom tabs */}
      {bottomTabs?.length > 0 && (
        <nav aria-label="Quick navigation" className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-900/15 pb-[env(safe-area-inset-bottom)]">
          <ul className="flex">
            {bottomTabs.map(({ id, label, icon: Icon }) => {
              const on = id === activeId;
              return (
                <li key={id} className="flex-1">
                  <button type="button" onClick={() => select(id)} aria-current={on ? 'page' : undefined}
                    className={`relative w-full min-h-14 flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${on ? 'text-gray-900' : 'text-gray-500 hover:text-gray-800'}`}>
                    {on && <span className="absolute top-0 inset-x-4 h-[2px] bg-gray-900" aria-hidden="true" />}
                    <Icon size={19} strokeWidth={on ? 2.2 : 1.7} aria-hidden="true" />
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
