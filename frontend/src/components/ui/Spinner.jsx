export const Spinner = ({ size = 'md', className = '' }) => {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-6 w-6 border-2',
    lg: 'h-10 w-10 border-[3px]',
  };
  return (
    <span
      className={`inline-block animate-spin rounded-full border-violet-500/30 border-t-violet-400 ${sizes[size]} ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
};

export const FullPageLoader = ({ label = 'Loading Eventrix...' }) => (
  <div className="min-h-screen bg-[#060913] flex flex-col items-center justify-center gap-4 text-slate-300">
    <div className="relative flex items-center justify-center">
      <div className="absolute h-16 w-16 rounded-full bg-violet-600/20 blur-xl animate-pulse" />
      <Spinner size="lg" />
    </div>
    <p className="text-sm font-medium tracking-wide text-slate-400">{label}</p>
  </div>
);

export const EventCardSkeleton = () => (
  <div className="glass-card rounded-2xl overflow-hidden animate-pulse">
    <div className="h-48 bg-slate-800/80" />
    <div className="p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="h-5 w-24 bg-slate-800 rounded-full" />
        <div className="h-5 w-16 bg-slate-800 rounded-md" />
      </div>
      <div className="h-6 w-3/4 bg-slate-800 rounded-md" />
      <div className="h-4 w-full bg-slate-800/70 rounded-md" />
      <div className="pt-3 border-t border-white/5 flex justify-between">
        <div className="h-4 w-28 bg-slate-800 rounded-md" />
        <div className="h-4 w-20 bg-slate-800 rounded-md" />
      </div>
    </div>
  </div>
);
