import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  Ticket,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';
import { FullPageLoader, Spinner } from '../components/ui/Spinner.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { formatCurrency, formatDate } from '../utils/formatters.js';

export const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, refreshUser } = useAuth();

  const [event, setEvent] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ticketQuantity, setTicketQuantity] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const isSaved = Boolean(
    user?.savedEvents?.some((savedId) => String(savedId) === String(event?._id))
  );

  const loadEvent = useCallback(async () => {
    try {
      const { data } = await api.get(`/events/${id}`);
      setEvent(data.event);
      setReviews(data.reviews || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to load event details.'));
      navigate('/explore', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to save events.');
      navigate('/login');
      return;
    }
    try {
      const { data } = await api.post(`/users/saved-events/${event._id}`);
      toast.success(data.message);
      await refreshUser();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleBooking = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to book tickets.');
      navigate('/login', { state: { from: { pathname: `/events/${id}` } } });
      return;
    }

    setBookingLoading(true);
    try {
      if (event.ticketPrice === 0) {
        const { data } = await api.post('/bookings', {
          eventId: event._id,
          ticketQuantity,
        });
        setConfirmedBooking(data.booking);
        toast.success('Registration confirmed!');
        await loadEvent();
        return;
      }

      // Paid event via Razorpay test mode
      const { data: orderData } = await api.post('/bookings/create-order', {
        eventId: event._id,
        ticketQuantity,
      });

      if (!window.Razorpay) {
        toast.error('Razorpay checkout script failed to load. Please refresh and try again.');
        return;
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: 'Eventrix',
        description: `${event.title} (${ticketQuantity} ticket${ticketQuantity > 1 ? 's' : ''})`,
        order_id: orderData.order.id,
        prefill: {
          name: user.name,
          email: user.email,
          contact: user.phone,
        },
        theme: { color: '#7c3aed' },
        modal: {
          ondismiss: () => {
            toast('Payment checkout cancelled');
          },
        },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/bookings/verify-payment', {
              eventId: event._id,
              ticketQuantity,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setConfirmedBooking(verifyRes.data.booking);
            toast.success('Payment verified & booking confirmed!');
            await loadEvent();
          } catch (verifyErr) {
            toast.error(getErrorMessage(verifyErr, 'Payment verification failed.'));
          }
        },
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.open();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBookingLoading(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Sign in to post a review.');
      return;
    }
    setReviewSubmitting(true);
    try {
      const { data } = await api.post(`/events/${event._id}/reviews`, reviewForm);
      setReviews((prev) => [data.review, ...prev]);
      setEvent((prev) => ({
        ...prev,
        averageRating: data.averageRating,
        reviewsCount: data.reviewsCount,
      }));
      setReviewForm({ rating: 5, comment: '' });
      toast.success('Review submitted!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading || !event) {
    return <FullPageLoader label="Loading event details..." />;
  }

  const maxSelectable = Math.min(20, event.availableSeats || 0);
  const estimatedTotal = event.ticketPrice * ticketQuantity;
  const isSoldOut = event.availableSeats <= 0;
  const isPastEvent = new Date(event.date) < new Date(new Date().setHours(0, 0, 0, 0));
  const isBookable = ['approved', 'published'].includes(event.status) && !isSoldOut && !isPastEvent;

  return (
    <div className="mesh-glow min-h-screen pb-20">
      {/* Banner */}
      <div className="relative h-72 sm:h-96 overflow-hidden border-b border-white/10">
        <img
          src={event.bannerImage}
          alt={event.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060913] via-[#060913]/55 to-black/30" />

        <div className="absolute bottom-6 left-0 right-0 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <Badge>{event.category?.name || 'Event'}</Badge>
            <Badge status={event.status}>{event.status.replace('_', ' ')}</Badge>
            {event.averageRating > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                <Star className="h-3.5 w-3.5 fill-amber-300" />
                {event.averageRating} ({event.reviewsCount})
              </span>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white max-w-4xl">
            {event.title}
          </h1>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left Column */}
          <div className="lg:col-span-8 space-y-8">
            {/* Key Metadata */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="glass-card rounded-2xl p-4 flex items-center gap-3.5">
                <Calendar className="h-5 w-5 text-violet-400 shrink-0" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Date</p>
                  <p className="text-sm font-semibold text-white">{formatDate(event.date)}</p>
                </div>
              </div>
              <div className="glass-card rounded-2xl p-4 flex items-center gap-3.5">
                <Clock className="h-5 w-5 text-blue-400 shrink-0" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Time</p>
                  <p className="text-sm font-semibold text-white">
                    {event.startTime} – {event.endTime}
                  </p>
                </div>
              </div>
              <div className="glass-card rounded-2xl p-4 flex items-center gap-3.5">
                <MapPin className="h-5 w-5 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Venue</p>
                  <p className="text-sm font-semibold text-white truncate">{event.location}</p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold text-white">About this event</h2>
                <button
                  type="button"
                  onClick={handleToggleSave}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                    isSaved
                      ? 'border-violet-500 bg-violet-500/20 text-violet-200'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-violet-400 text-violet-400' : ''}`} />
                  {isSaved ? 'Saved' : 'Save Event'}
                </button>
              </div>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>

            {/* Organizer */}
            <div className="glass-card rounded-3xl p-6 flex items-center gap-4">
              {event.organizer?.profileImage ? (
                <img
                  src={event.organizer.profileImage}
                  alt={event.organizer.name}
                  className="h-14 w-14 rounded-2xl object-cover border border-white/10"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600/30 text-lg font-bold text-violet-200">
                  {event.organizer?.name?.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">Organized by</p>
                <p className="text-base font-bold text-white">
                  {event.organizer?.organizationName || event.organizer?.name}
                </p>
                {event.organizer?.bio && (
                  <p className="mt-1 text-xs text-slate-400">{event.organizer.bio}</p>
                )}
              </div>
            </div>

            {/* Reviews */}
            <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white">
                  Attendee Reviews ({reviews.length})
                </h2>
              </div>

              {isAuthenticated && (
                <form onSubmit={handleReviewSubmit} className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">Rate this event</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                          className="p-0.5"
                        >
                          <Star
                            className={`h-5 w-5 ${
                              star <= reviewForm.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-600'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    required
                    minLength={3}
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                    placeholder="Share your thoughts about this event..."
                    className="w-full rounded-xl border border-white/10 bg-[#0b1120] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
                  >
                    {reviewSubmitting ? 'Posting...' : 'Submit Review'}
                  </button>
                </form>
              )}

              {reviews.length > 0 ? (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div key={rev._id} className="border-b border-white/10 pb-4 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-white">{rev.user?.name || 'Attendee'}</p>
                        <div className="flex items-center gap-1 text-amber-400 text-xs">
                          <Star className="h-3.5 w-3.5 fill-amber-400" />
                          {rev.rating}/5
                        </div>
                      </div>
                      <p className="mt-1 text-sm text-slate-300">{rev.comment}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{formatDate(rev.createdAt)}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">No reviews yet. Be the first to share feedback.</p>
              )}
            </div>
          </div>

          {/* Right Booking Sidebar */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 glass-card rounded-3xl p-6 space-y-6">
              {confirmedBooking ? (
                <div className="text-center space-y-4 py-2">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">Booking Confirmed!</h3>
                  <p className="text-xs text-slate-400">
                    Booking ID:{' '}
                    <span className="font-mono font-semibold text-violet-300">
                      {confirmedBooking.bookingId}
                    </span>
                  </p>
                  <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-left text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Tickets</span>
                      <span className="text-white font-medium">{confirmedBooking.ticketQuantity}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Amount Paid</span>
                      <span className="text-white font-medium">
                        {formatCurrency(confirmedBooking.totalAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Status</span>
                      <span className="text-emerald-400 font-semibold capitalize">
                        {confirmedBooking.bookingStatus}
                      </span>
                    </div>
                  </div>
                  <Link
                    to="/user/bookings"
                    className="block w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3 text-sm font-semibold text-white"
                  >
                    View in My Bookings
                  </Link>
                </div>
              ) : (
                <>
                  <div className="flex items-baseline justify-between border-b border-white/10 pb-4">
                    <div>
                      <p className="text-xs text-slate-400">Ticket Price</p>
                      <p className="font-display text-3xl font-extrabold text-white">
                        {formatCurrency(event.ticketPrice)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Availability</p>
                      <p className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-400">
                        <Users className="h-4 w-4" />
                        {event.availableSeats} / {event.capacity}
                      </p>
                    </div>
                  </div>

                  {isBookable ? (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-2">
                          Select Ticket Quantity
                        </label>
                        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => setTicketQuantity((q) => Math.max(1, q - 1))}
                            className="rounded-lg bg-white/5 p-1.5 text-slate-200 hover:bg-white/10"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="text-base font-bold text-white">{ticketQuantity}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setTicketQuantity((q) => Math.min(maxSelectable, q + 1))
                            }
                            className="rounded-lg bg-white/5 p-1.5 text-slate-200 hover:bg-white/10"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4 space-y-2 text-sm">
                        <div className="flex justify-between text-slate-400">
                          <span>
                            {ticketQuantity} × {formatCurrency(event.ticketPrice)}
                          </span>
                          <span>{formatCurrency(estimatedTotal)}</span>
                        </div>
                        <div className="flex justify-between border-t border-white/10 pt-2 font-bold text-white">
                          <span>Total Amount</span>
                          <span>{formatCurrency(estimatedTotal)}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={bookingLoading}
                        onClick={handleBooking}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-3.5 text-sm font-semibold text-white shadow-xl hover:from-violet-500 hover:to-blue-500 disabled:opacity-60 transition"
                      >
                        {bookingLoading ? <Spinner size="sm" /> : <Ticket className="h-4 w-4" />}
                        {bookingLoading
                          ? 'Processing...'
                          : event.ticketPrice === 0
                          ? 'Confirm Free Registration'
                          : 'Proceed to Razorpay Checkout'}
                      </button>

                      <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                        Server-verified pricing & instant seat reservation
                      </p>
                    </>
                  ) : (
                    <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-center">
                      <p className="text-sm font-semibold text-rose-200">
                        {isPastEvent
                          ? 'Event Ended'
                          : isSoldOut
                          ? 'Sold Out'
                          : 'Registration Unavailable'}
                      </p>
                      <p className="mt-1 text-xs text-rose-300/80">
                        {isPastEvent
                          ? 'This event date has already passed.'
                          : isSoldOut
                          ? 'All seats for this event have been reserved.'
                          : `This event is currently marked as ${event.status.replace('_', ' ')}.`}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
