import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { formatCurrency, formatDate } from '../../utils/formatters.js';

export const UserBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  const loadBookings = async () => {
    try {
      const { data } = await api.get('/bookings/my');
      setBookings(data.bookings || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    setCancellingId(bookingId);
    try {
      const { data } = await api.delete(`/bookings/${bookingId}`);
      toast.success(data.message || 'Booking cancelled');
      setBookings((prev) =>
        prev.map((b) =>
          b._id === bookingId
            ? {
                ...b,
                bookingStatus: 'cancelled',
                paymentStatus: data.booking?.paymentStatus || b.paymentStatus,
              }
            : b
        )
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">My Bookings & History</h2>
        <p className="mt-1 text-sm text-slate-400">
          View your confirmed passes, payment status, or cancel an upcoming reservation.
        </p>
      </div>

      {bookings.length > 0 ? (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <div
              key={booking._id}
              className="glass-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="flex items-start gap-4">
                {booking.event?.bannerImage && (
                  <img
                    src={booking.event.bannerImage}
                    alt={booking.event.title}
                    className="h-20 w-28 rounded-xl object-cover shrink-0 border border-white/10 hidden sm:block"
                  />
                )}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-violet-300 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-md">
                      {booking.bookingId}
                    </span>
                    <Badge status={booking.bookingStatus}>{booking.bookingStatus}</Badge>
                    <Badge status={booking.paymentStatus === 'paid' ? 'confirmed' : 'draft'}>
                      Payment: {booking.paymentStatus}
                    </Badge>
                  </div>

                  <h3 className="text-base font-bold text-white">
                    {booking.event ? (
                      <Link to={`/events/${booking.event._id}`} className="hover:text-violet-300">
                        {booking.event.title}
                      </Link>
                    ) : (
                      'Event Removed'
                    )}
                  </h3>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-violet-400" />
                      {formatDate(booking.event?.date)} • {booking.event?.startTime}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-blue-400" />
                      {booking.event?.location || 'Venue TBD'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <Ticket className="h-3.5 w-3.5 text-emerald-400" />
                      {booking.ticketQuantity} ticket{booking.ticketQuantity > 1 ? 's' : ''} •{' '}
                      {formatCurrency(booking.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {booking.bookingStatus !== 'cancelled' && (
                  <button
                    type="button"
                    disabled={cancellingId === booking._id}
                    onClick={() => handleCancel(booking._id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 transition"
                  >
                    {cancellingId === booking._id ? (
                      <Spinner size="sm" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                    Cancel Booking
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No bookings found"
          description="You haven't booked any events yet. Explore upcoming events to reserve your seat."
          actionLabel="Explore Events"
          actionTo="/explore"
        />
      )}
    </div>
  );
};
