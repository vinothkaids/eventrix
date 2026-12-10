import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, DollarSign, ShieldAlert, Ticket, Users, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api.js';
import { StatCard } from '../../components/ui/StatCard.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { formatCurrency, formatDate, formatEventStatus } from '../../utils/formatters.js';

export const AdminOverview = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      const { data } = await api.get('/admin/dashboard');
      setDashboard(data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickApprove = async (eventId) => {
    try {
      await api.put(`/admin/events/${eventId}/status`, { status: 'published' });
      toast.success('Event approved and published!');
      loadDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const stats = dashboard?.stats || {};
  const recentEvents = dashboard?.recentEvents || [];
  const recentBookings = dashboard?.recentBookings || [];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Platform Command Center</h2>
        <p className="mt-1 text-sm text-slate-400">
          Monitor platform activity, approve organizer submissions, and oversee revenue.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Total Users" value={stats.totalUsers || 0} icon={Users} accent="blue" />
        <StatCard
          title="Organizers"
          value={stats.totalOrganizers || 0}
          icon={Briefcase}
          accent="violet"
        />
        <StatCard
          title="Total Events"
          value={stats.totalEvents || 0}
          subtitle={`${stats.pendingApprovals || 0} pending review`}
          icon={Calendar}
          accent="amber"
        />
        <StatCard
          title="Bookings"
          value={stats.totalBookings || 0}
          icon={Ticket}
          accent="blue"
        />
        <StatCard
          title="Total Revenue"
          value={formatCurrency(stats.totalRevenue || 0)}
          icon={DollarSign}
          accent="emerald"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Events & Pending Approvals */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              Recent Events & Approvals
            </h3>
            <Link to="/admin/events" className="text-xs font-medium text-violet-400 hover:text-violet-300">
              Manage all →
            </Link>
          </div>

          <div className="space-y-3">
            {recentEvents.map((ev) => (
              <div
                key={ev._id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/60 p-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{ev.title}</p>
                  <p className="text-xs text-slate-400 truncate">
                    {ev.organizer?.organizationName || ev.organizer?.name} • {formatDate(ev.date)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge status={ev.status}>{formatEventStatus(ev.status)}</Badge>
                  {ev.status === 'pending_approval' && (
                    <button
                      type="button"
                      onClick={() => handleQuickApprove(ev._id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 border border-emerald-500/30 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Publish
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Ticket className="h-4 w-4 text-blue-400" />
              Latest Platform Bookings
            </h3>
            <Link to="/admin/bookings" className="text-xs font-medium text-violet-400 hover:text-violet-300">
              View all →
            </Link>
          </div>

          <div className="space-y-3">
            {recentBookings.map((b) => (
              <div
                key={b._id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/60 p-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {b.event?.title || 'Event'}
                  </p>
                  <p className="text-xs text-slate-400">
                    {b.user?.name} • <span className="font-mono">{b.bookingId}</span>
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-white">{formatCurrency(b.totalAmount)}</p>
                  <Badge status={b.bookingStatus}>{b.bookingStatus}</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
