import { getStatusBadgeClasses } from '../../utils/formatters.js';

export const Badge = ({ children, status, className = '' }) => {
  const colorClasses = status
    ? getStatusBadgeClasses(status)
    : 'bg-violet-500/15 text-violet-300 border-violet-500/30';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${colorClasses} ${className}`}
    >
      {children}
    </span>
  );
};
