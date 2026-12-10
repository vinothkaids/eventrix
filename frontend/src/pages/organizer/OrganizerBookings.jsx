import { useEffect, useState } from 'react';
import { Ticket } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { formatCurrency, formatDate } from '../../utils/formatters.js';

export const OrganizerBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [myEvents, setMyEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/events?mine=true&limit=50')
      .then((res) => setMyEvents(res.data?.events || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const query = selectedEvent ? `?eventId=${selectedEvent}` : '';
    api
      .get(`/events/organizer/bookings${query}`)
      .then((res) => setBookings(res.data?.bookings || []))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [selectedEvent]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Event Registrations</h2>
          <p className="mt-1 text-sm text-slate-400">
            Inspect attendee bookings and payment statuses across your events.
          </p>
        </div>
        <select
          value={selectedEvent}
          onChange={(e) => setSelectedEvent(e.target.value)}
          className="rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
        >
          <option value="">All My Events</option>
          {myEvents.map((ev) => (
            <option key={ev._id} value={ev._id}>
              {ev.title}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : bookings.length > 0 ? (
        <div className="glass-card rounded-2xl p-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                <th className="pb-3 pr-4">Booking ID</th>
                <th className="pb-3 pr-4">Attendee</th>
                <th className="pb-3 pr-4">Event</th>
                <th className="pb-3 pr-4">Tickets</th>
                <th className="pb-3 pr-4">Total</th>
                <th className="pb-3 pr-4">Payment</th>
                <th className="pb-3">Booking Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {bookings.map((b) => (
                <tr key={b._id} className="text-slate-300">
                  <td className="py-3.5 pr-4 font-mono text-xs text-violet-300">{b.bookingId}</td>
                  <td className="py-3.5 pr-4">
                    <p className="font-medium text-white">{b.user?.name}</p>
                    <p className="text-xs text-slate-400">
                      {b.user?.email} • {b.user?.phone}
                    </p>
                  </td>
                  <td className="py-3.5 pr-4">
                    <p className="text-white">{b.event?.title}</p>
                    <p className="text-xs text-slate-400">{formatDate(b.event?.date)}</p>
                  </td>
                  <td className="py-3.5 pr-4">{b.ticketQuantity}</td>
                  <td className="py-3.5 pr-4 font-medium text-white">{formatCurrency(b.totalAmount)}</td>
                  <td className="py-3.5 pr-4">
                    <Badge status={b.paymentStatus === 'paid' ? 'confirmed' : 'draft'}>
                      {b.paymentStatus}
                    </Badge>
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
          icon={Ticket}
          title="No registrations found"
          description="No attendee bookings match the selected filter yet."
        />
      )}
    </div>
  );
};
