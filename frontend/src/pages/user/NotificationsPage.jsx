import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api.js';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { formatDate } from '../../utils/formatters.js';

export const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/users/notifications')
      .then((res) => setNotifications(res.data?.notifications || []))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const markRead = async (id) => {
    try {
      await api.put(`/users/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const markAllRead = async () => {
    try {
      await api.put('/users/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success('All notifications marked as read');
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Notifications</h2>
          <p className="mt-1 text-sm text-slate-400">Updates on your bookings, events, and account.</p>
        </div>
        {notifications.some((n) => !n.isRead) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-white hover:bg-white/10"
          >
            <CheckCheck className="h-4 w-4 text-violet-400" />
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length > 0 ? (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.isRead && markRead(n._id)}
              className={`glass-card rounded-2xl p-4 flex items-start justify-between gap-4 transition ${
                !n.isRead ? 'border-violet-500/40 bg-violet-500/5 cursor-pointer' : 'opacity-80'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    !n.isRead
                      ? 'bg-violet-500/20 text-violet-300'
                      : 'bg-white/5 text-slate-400'
                  }`}
                >
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{n.title}</h3>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">{n.message}</p>
                  <p className="mt-1.5 text-[11px] text-slate-500">{formatDate(n.createdAt)}</p>
                </div>
              </div>
              {!n.isRead && <span className="h-2.5 w-2.5 rounded-full bg-violet-400 shrink-0 mt-2" />}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Notifications for new bookings, event approvals, and account alerts appear here."
        />
      )}
    </div>
  );
};
