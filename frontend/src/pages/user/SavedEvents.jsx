import { useEffect, useState } from 'react';
import { BookmarkMinus } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api.js';
import { useAuth } from '../../hooks/useAuth.js';
import { EventCard } from '../../components/cards/EventCard.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';

export const SavedEvents = () => {
  const { refreshUser } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSaved = async () => {
    try {
      const { data } = await api.get('/users/saved-events');
      setEvents(data.savedEvents || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSaved();
  }, []);

  const handleUnsave = async (eventId) => {
    try {
      const { data } = await api.post(`/users/saved-events/${eventId}`);
      toast.success(data.message);
      setEvents((prev) => prev.filter((e) => e._id !== eventId));
      await refreshUser();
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
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Saved Events</h2>
        <p className="mt-1 text-sm text-slate-400">Events you bookmarked for quick access.</p>
      </div>

      {events.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <div key={ev._id} className="space-y-2">
              <EventCard event={ev} />
              <button
                type="button"
                onClick={() => handleUnsave(ev._id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-medium text-slate-300 hover:bg-rose-500/15 hover:text-rose-300 transition"
              >
                <BookmarkMinus className="h-3.5 w-3.5" /> Remove from Saved
              </button>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No saved events"
          description="Tap 'Save Event' on any event page to keep track of experiences you want to attend."
          actionLabel="Discover Events"
          actionTo="/explore"
        />
      )}
    </div>
  );
};
