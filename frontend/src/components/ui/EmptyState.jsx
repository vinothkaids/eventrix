import { CalendarX2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const EmptyState = ({
  icon: Icon = CalendarX2,
  title = 'Nothing found here yet',
  description = 'Try adjusting your filters or explore other experiences.',
  actionLabel,
  actionTo,
  onAction,
}) => (
  <div className="glass-card rounded-2xl p-10 text-center max-w-lg mx-auto">
    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 border border-violet-500/20 text-violet-400">
      <Icon className="h-7 w-7" />
    </div>
    <h3 className="text-lg font-semibold text-white">{title}</h3>
    <p className="mt-2 text-sm text-slate-400 leading-relaxed">{description}</p>
    {actionLabel && actionTo && (
      <Link
        to={actionTo}
        className="mt-6 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:from-violet-500 hover:to-blue-500 transition shadow-lg shadow-violet-900/30"
      >
        {actionLabel}
      </Link>
    )}
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-6 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:from-violet-500 hover:to-blue-500 transition shadow-lg shadow-violet-900/30"
      >
        {actionLabel}
      </button>
    )}
  </div>
);
