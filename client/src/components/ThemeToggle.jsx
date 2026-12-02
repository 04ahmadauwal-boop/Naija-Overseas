import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/**
 * variant="button"    — one button that flips light/dark (utility bars, sidebars)
 * variant="segmented" — Light / Dark / System choice (menus, settings)
 * tone="onDark"       — for use on ink/forest panels (utility bar, dashboard sidebars)
 */
export default function ThemeToggle({ variant = 'button', tone = 'default', className = '' }) {
  const { theme, preference, setPreference, toggle } = useTheme();
  const onDark = tone === 'onDark';

  if (variant === 'segmented') {
    const options = [
      { value: 'light', label: 'Light', icon: Sun },
      { value: 'dark', label: 'Dark', icon: Moon },
      { value: 'system', label: 'System', icon: Monitor },
    ];
    return (
      <div role="radiogroup" aria-label="Colour theme"
        className={`inline-flex p-1 rounded-full border ${onDark ? 'border-white/20' : 'border-gray-900/20'} ${className}`}>
        {options.map(({ value, label, icon: Icon }) => {
          const active = preference === value;
          return (
            <button key={value} type="button" role="radio" aria-checked={active} onClick={() => setPreference(value)}
              className={`inline-flex items-center gap-1.5 min-h-10 px-3.5 rounded-full text-[14px] font-medium transition-colors ${
                active
                  ? (onDark ? 'bg-white/15 text-white' : 'bg-gray-100 text-gray-900')
                  : (onDark ? 'text-white/70 hover:text-white' : 'text-gray-600 hover:text-gray-900')
              }`}>
              <Icon size={15} aria-hidden="true" /> {label}
            </button>
          );
        })}
      </div>
    );
  }

  const next = theme === 'dark' ? 'light' : 'dark';
  const Icon = theme === 'dark' ? Sun : Moon;
  return (
    <button type="button" onClick={toggle} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}
      className={`inline-flex items-center gap-1.5 transition-colors ${
        onDark ? 'text-white/75 hover:text-white' : 'text-gray-700 hover:text-gray-900'
      } ${className}`}>
      <Icon size={15} aria-hidden="true" />
      <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
    </button>
  );
}
