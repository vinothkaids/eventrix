import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Star, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { formatCurrency, formatDate, formatEventStatus } from '../../utils/formatters.js';

export const AdminEvents = () => {
  const [events, setEvents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const loadEvents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      const { data } = await api.get(`/admin/events?${params.toString()}`);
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

  const updateEvent = async (eventId, payload) => {
    try {
      const { data } = await api.put(`/admin/events/${eventId}/status`, payload);
      setEvents((prev) => prev.map((e) => (e._id === eventId ? data.event : e)));
      toast.success(data.message);
      setRejectingId(null);
      setRejectionReason('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Event Moderation & Approvals</h2>
          <p className="mt-1 text-sm text-slate-400">
            Approve, publish, feature, or reject organizer-submitted events.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="pending_approval">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="published">Published</option>
          <option value="rejected">Rejected</option>
          <option value="draft">Draft</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : (
        <div className="space-y-4">
          {events.map((ev) => (
            <div key={ev._id} className="glass-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <img
                    src={ev.bannerImage}
                    alt={ev.title}
                    className="h-20 w-32 rounded-xl object-cover shrink-0 border border-white/10 hidden sm:block"
                  />
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge status={ev.status}>{formatEventStatus(ev.status)}</Badge>
                      <Badge>{ev.category?.name}</Badge>
                      {ev.isFeatured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                          <Sparkles className="h-3 w-3" /> Featured
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-white">{ev.title}</h3>
                    <p className="text-xs text-slate-400">
                      Organizer: <span className="text-slate-200">{ev.organizer?.name}</span> •{' '}
                      {formatDate(ev.date)} • {ev.location} • {formatCurrency(ev.ticketPrice)} •{' '}
                      {ev.availableSeats}/{ev.capacity} seats
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateEvent(ev._id, { status: 'published' })}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600/20 border border-emerald-500/30 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/30"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Publish
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRejectingId(ev._id);
                      setRejectionReason(ev.rejectionReason || '');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateEvent(ev._id, { status: ev.status, isFeatured: !ev.isFeatured })
                    }
                    className={`inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      ev.isFeatured
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Star className="h-3.5 w-3.5" />
                    {ev.isFeatured ? 'Unfeature' : 'Feature'}
                  </button>
                </div>
              </div>

              {rejectingId === ev._id && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-4 flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Provide clear rejection reason for the organizer..."
                    className="flex-1 rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2 text-xs text-white focus:border-rose-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateEvent(ev._id, {
                        status: 'rejected',
                        rejectionReason: rejectionReason || 'Event requires revisions.',
                      })
                    }
                    className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Confirm Rejection
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
