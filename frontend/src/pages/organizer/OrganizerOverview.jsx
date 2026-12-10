import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, DollarSign, PlusCircle, Ticket, Users } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../hooks/useAuth.js';
import { StatCard } from '../../components/ui/StatCard.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { formatCurrency, formatDate } from '../../utils/formatters.js';

export const OrganizerOverview = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/events/organizer/stats')
      .then((res) => {
        setStats(res.data.stats);
        setRecentBookings(res.data.recentBookings || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            {user?.organizationName || user?.name}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Monitor event approvals, ticket velocity, and attendee registrations.
          </p>
        </div>
        <Link
          to="/organizer/events/new"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
        >
          <PlusCircle className="h-4 w-4" />
          Create Event
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Events"
          value={stats?.totalEvents || 0}
          subtitle={`${stats?.publishedEvents || 0} published • ${stats?.pendingEvents || 0} pending`}
          icon={Calendar}
          accent="violet"
        />
        <StatCard
          title="Confirmed Bookings"
          value={stats?.totalBookings || 0}
          icon={Ticket}
          accent="blue"
        />
        <StatCard
          title="Tickets Sold"
          value={stats?.totalTicketsSold || 0}
          icon={Users}
          accent="amber"
        />
        <StatCard
          title="Gross Revenue"
          value={formatCurrency(stats?.totalRevenue || 0)}
          icon={DollarSign}
          accent="emerald"
        />
      </div>

      <div className="glass-card rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-white">Recent Attendee Registrations</h3>
          <Link to="/organizer/bookings" className="text-xs font-medium text-violet-400 hover:text-violet-300">
            Manage all →
          </Link>
        </div>

        {recentBookings.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                  <th className="pb-3 pr-4">Booking ID</th>
                  <th className="pb-3 pr-4">Attendee</th>
                  <th className="pb-3 pr-4">Event</th>
                  <th className="pb-3 pr-4">Qty</th>
                  <th className="pb-3 pr-4">Amount</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentBookings.map((b) => (
                  <tr key={b._id} className="text-slate-300">
                    <td className="py-3 pr-4 font-mono text-xs text-violet-300">{b.bookingId}</td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-white">{b.user?.name}</p>
                      <p className="text-xs text-slate-400">{b.user?.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="text-white">{b.event?.title}</p>
                      <p className="text-xs text-slate-400">{formatDate(b.event?.date)}</p>
                    </td>
                    <td className="py-3 pr-4">{b.ticketQuantity}</td>
                    <td className="py-3 pr-4 font-medium text-white">{formatCurrency(b.totalAmount)}</td>
                    <td className="py-3">
                      <Badge status={b.bookingStatus}>{b.bookingStatus}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No registrations yet"
            description="Create and publish an event so attendees can discover and reserve seats."
            actionLabel="Create First Event"
            actionTo="/organizer/events/new"
          />
        )}
      </div>
    </div>
  );
};
