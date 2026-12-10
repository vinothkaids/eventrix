import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Bookmark, CalendarCheck2, CheckCircle2, ArrowRight } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../hooks/useAuth.js';
import { StatCard } from '../../components/ui/StatCard.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { formatCurrency, formatDate } from '../../utils/formatters.js';

export const UserOverview = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/users/dashboard')
      .then((res) => setData(res.data))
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

  const stats = data?.stats || { upcomingBookings: 0, completedEvents: 0, savedEvents: 0 };
  const recentBookings = data?.recentBookings || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Welcome back, {user?.name}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Track your upcoming passes, saved events, and notifications.
          </p>
        </div>
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          Explore Events <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Upcoming Bookings"
          value={stats.upcomingBookings}
          icon={CalendarCheck2}
          accent="violet"
        />
        <StatCard
          title="Completed Events"
          value={stats.completedEvents}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Saved Events"
          value={stats.savedEvents}
          icon={Bookmark}
          accent="blue"
        />
        <StatCard
          title="Unread Alerts"
          value={data?.unreadNotifications || 0}
          icon={Bell}
          accent="amber"
        />
      </div>

      <div className="glass-card rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-white">Recent Bookings</h3>
          <Link to="/user/bookings" className="text-xs font-medium text-violet-400 hover:text-violet-300">
            View all →
          </Link>
        </div>

        {recentBookings.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                  <th className="pb-3 pr-4">Booking ID</th>
                  <th className="pb-3 pr-4">Event</th>
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 pr-4">Tickets</th>
                  <th className="pb-3 pr-4">Total</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentBookings.map((b) => (
                  <tr key={b._id} className="text-slate-300">
                    <td className="py-3.5 pr-4 font-mono text-xs text-violet-300">{b.bookingId}</td>
                    <td className="py-3.5 pr-4 font-medium text-white">
                      {b.event ? (
                        <Link to={`/events/${b.event._id}`} className="hover:text-violet-300">
                          {b.event.title}
                        </Link>
                      ) : (
                        'Unavailable Event'
                      )}
                    </td>
                    <td className="py-3.5 pr-4 text-xs">{formatDate(b.event?.date)}</td>
                    <td className="py-3.5 pr-4">{b.ticketQuantity}</td>
                    <td className="py-3.5 pr-4 font-medium text-white">
                      {formatCurrency(b.totalAmount)}
                    </td>
                    <td className="py-3.5">
                      <Badge status={b.bookingStatus}>{b.bookingStatus}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No bookings yet"
            description="Discover upcoming concerts, conferences, and workshops on Eventrix."
            actionLabel="Explore Events"
            actionTo="/explore"
          />
        )}
      </div>
    </div>
  );
};
