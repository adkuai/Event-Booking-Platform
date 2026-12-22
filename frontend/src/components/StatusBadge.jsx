const STATUS_STYLES = {
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  confirmed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  rejected: 'border-rose-200 bg-rose-50 text-rose-700',
  cancelled: 'border-slate-200 bg-slate-100 text-slate-600',
  active: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  completed: 'border-slate-200 bg-slate-100 text-slate-700',
};

const STATUS_DOTS = {
  pending: 'bg-amber-500',
  confirmed: 'bg-emerald-500',
  rejected: 'bg-rose-500',
  cancelled: 'bg-slate-400',
  active: 'bg-indigo-500',
  completed: 'bg-slate-500',
};

export default function StatusBadge({ status }) {
  const key = String(status || 'pending').toLowerCase();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
        STATUS_STYLES[key] || STATUS_STYLES.pending
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOTS[key] || STATUS_DOTS.pending}`} />
      {key}
    </span>
  );
}
