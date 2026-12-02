import { useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';

// "Other" — lets a tutor add something that is not in the preset list.
// Custom entries show as selected chips that can be removed.
export default function OtherOption({ presets, selected, onAdd, onRemove, placeholder, noun = 'item' }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const custom = selected.filter((v) => !presets.some((p) => p.value === v));

  const add = () => {
    const v = value.trim().replace(/\s+/g, ' ');
    if (!v) return;
    if (v.length > 60) { toast.error('Please keep it under 60 characters.'); return; }
    const preset = presets.find((p) => p.value.toLowerCase() === v.toLowerCase() || p.label.toLowerCase() === v.toLowerCase());
    if (preset) {
      if (!selected.includes(preset.value)) onAdd(preset.value);
      toast.success(`“${preset.label}” is already in the list, so we’ve ticked it for you`);
    } else if (selected.some((x) => x.toLowerCase() === v.toLowerCase())) {
      toast(`You have already added “${v}”`);
    } else {
      onAdd(v);
    }
    setValue('');
  };

  return (
    <>
      {custom.map((v) => (
        <span key={v} className="inline-flex items-center gap-1 min-h-9 pl-3 pr-1 text-[13px] font-semibold border bg-gray-900 border-gray-900 text-white">
          {v}
          <button type="button" onClick={() => onRemove(v)} aria-label={`Remove ${v}`}
            className="w-7 h-7 flex items-center justify-center hover:bg-white/15">
            <X size={13} />
          </button>
        </span>
      ))}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className={`min-h-9 px-3 text-[13px] font-semibold border border-dashed bg-white transition-colors ${open ? 'border-gray-900 text-gray-900' : 'border-gray-900/30 text-gray-800 hover:border-gray-900'}`}>
        + Something else
      </button>
      {open && (
        <div className="basis-full flex flex-wrap items-center gap-2 pt-1">
          <label className="sr-only" htmlFor={`other-${noun}`}>Add another {noun}</label>
          <input
            id={`other-${noun}`}
            type="text"
            value={value}
            autoFocus
            maxLength={60}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } if (e.key === 'Escape') setOpen(false); }}
            placeholder={placeholder}
            className="flex-1 min-w-48 border border-gray-900/20 px-3 py-2 text-[14px] focus:outline-none focus:border-gray-900 bg-white"
          />
          <button type="button" onClick={add} disabled={!value.trim()}
            className="min-h-10 px-4 rounded-full bg-gray-900 text-white text-[14px] font-semibold hover:bg-green-700 transition-colors disabled:opacity-40">
            Add
          </button>
        </div>
      )}
    </>
  );
}
