import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { formatCurrency, formatDate } from '../../utils/formatters.js';

export const AdminBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    api
      .get(`/admin/bookings?${params.toString()}`)
      .then((res) => setBookings(res.data?.bookings || []))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">All Platform Bookings</h2>
          <p className="mt-1 text-sm text-slate-400">
            Audit ticket transactions, payment status, and cancellations.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="pending">Pending</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                <th className="pb-3 pr-4">Booking ID</th>
                <th className="pb-3 pr-4">User</th>
                <th className="pb-3 pr-4">Event</th>
                <th className="pb-3 pr-4">Tickets</th>
                <th className="pb-3 pr-4">Total</th>
                <th className="pb-3 pr-4">Payment</th>
                <th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {bookings.map((b) => (
                <tr key={b._id} className="text-slate-300">
                  <td className="py-3.5 pr-4 font-mono text-xs text-violet-300">{b.bookingId}</td>
                  <td className="py-3.5 pr-4">
                    <p className="font-medium text-white">{b.user?.name}</p>
                    <p className="text-xs text-slate-400">{b.user?.email}</p>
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
      )}
    </div>
  );
};
