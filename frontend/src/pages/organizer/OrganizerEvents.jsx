import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, PlusCircle, Trash2, Send, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { formatCurrency, formatDate, formatEventStatus } from '../../utils/formatters.js';

export const OrganizerEvents = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const loadEvents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ mine: 'true', limit: '50' });
      if (statusFilter) params.set('status', statusFilter);
      const { data } = await api.get(`/events?${params.toString()}`);
      setEvents(data.events || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [statusFilter]);

  const handleStatusChange = async (eventId, nextStatus) => {
    try {
      const { data } = await api.put(`/events/${eventId}`, { status: nextStatus });
      setEvents((prev) => prev.map((e) => (e._id === eventId ? data.event : e)));
      toast.success(`Event status updated to ${formatEventStatus(nextStatus)}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (eventId) => {
    try {
      await api.delete(`/events/${eventId}`);
      setEvents((prev) => prev.filter((e) => e._id !== eventId));
      toast.success('Event deleted');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Manage My Events</h2>
          <p className="mt-1 text-sm text-slate-400">
            Create, edit, publish approved events, or track seat availability.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="published">Published</option>
            <option value="rejected">Rejected</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <Link
            to="/organizer/events/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            <PlusCircle className="h-4 w-4" />
            New Event
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : events.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2">
          {events.map((ev) => (
            <div key={ev._id} className="glass-card rounded-2xl overflow-hidden flex flex-col">
              <div className="relative h-40 bg-slate-900">
                <img src={ev.bannerImage} alt={ev.title} className="h-full w-full object-cover" />
                <div className="absolute top-3 left-3 flex gap-2">
                  <Badge status={ev.status}>{formatEventStatus(ev.status)}</Badge>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{ev.category?.name}</span>
                    <span className="font-semibold text-white">{formatCurrency(ev.ticketPrice)}</span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-bold text-white">{ev.title}</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatDate(ev.date)} • {ev.startTime} • {ev.location}
                  </p>
                  <p className="mt-2 text-xs text-slate-300">
                    Seats available: <span className="font-semibold">{ev.availableSeats}</span> /{' '}
                    {ev.capacity}
                  </p>
                  {ev.status === 'rejected' && ev.rejectionReason && (
                    <p className="mt-2 rounded-lg bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 text-xs text-rose-300">
                      Rejection note: {ev.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
                  <Link
                    to={`/events/${ev._id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    <Eye className="h-3.5 w-3.5" /> View
                  </Link>
                  <Link
                    to={`/organizer/events/${ev._id}/edit`}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </Link>

                  {ev.status === 'draft' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(ev._id, 'pending_approval')}
                      className="inline-flex items-center gap-1 rounded-lg bg-violet-600/20 border border-violet-500/30 px-3 py-1.5 text-xs font-medium text-violet-200 hover:bg-violet-600/30"
                    >
                      <Send className="h-3.5 w-3.5" /> Submit for Approval
                    </button>
                  )}

                  {ev.status === 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(ev._id, 'published')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 border border-emerald-500/30 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-600/30"
                    >
                      Publish Now
                    </button>
                  )}

                  {['approved', 'published'].includes(ev.status) && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(ev._id, 'cancelled')}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20"
                    >
                      Cancel
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(ev._id)}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No events created yet"
          description="Launch your first event with Cloudinary banner upload and real-time capacity controls."
          actionLabel="Create Event"
          actionTo="/organizer/events/new"
        />
      )}
    </div>
  );
};
