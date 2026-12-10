export const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  if (num === 0) return 'Free';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDate = (dateValue, options = {}) => {
  if (!dateValue) return 'TBD';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'TBD';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  });
};

export const formatEventStatus = (status) => {
  const map = {
    draft: 'Draft',
    pending_approval: 'Pending Approval',
    approved: 'Approved',
    rejected: 'Rejected',
    published: 'Published',
    completed: 'Completed',
    cancelled: 'Cancelled',
  };
  return map[status] || status;
};

export const getStatusBadgeClasses = (status) => {
  const map = {
    draft: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    pending_approval: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    published: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    completed: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    cancelled: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    confirmed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    suspended: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  };
  return map[status] || 'bg-slate-500/15 text-slate-300 border-slate-500/30';
};

export const getDashboardPathForRole = (role) => {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'organizer') return '/organizer/dashboard';
  return '/user/dashboard';
};
