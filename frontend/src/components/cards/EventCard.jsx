import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, Star, ArrowUpRight } from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/formatters.js';

export const EventCard = ({ event }) => {
  const categoryName = event.category?.name || (typeof event.category === 'string' ? event.category : 'Event');
  const price = Number(event.ticketPrice ?? 0);
  const capacity = Number(event.capacity || 0);
  const availableSeats = Number(event.availableSeats ?? capacity);
  const seatsPercent = capacity
    ? Math.max(0, Math.min(100, Math.round((availableSeats / capacity) * 100)))
    : 0;
  const fallbackBanner =
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80';

  return (
    <Link
      to={`/events/${event._id}`}
      className="group glass-card rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-2xl hover:shadow-violet-950/30"
    >
      <div className="relative h-48 overflow-hidden bg-slate-900">
        <img
          src={event.bannerImage || fallbackBanner}
          onError={(e) => {
            e.currentTarget.src = fallbackBanner;
          }}
          alt={event.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120] via-transparent to-black/20" />

        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#060913]/80 backdrop-blur-md border border-white/15 px-3 py-1 text-xs font-medium text-slate-100">
            {categoryName}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md border ${
              price === 0
                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
                : 'bg-violet-600/80 text-white border-violet-400/40'
            }`}
          >
            {formatCurrency(price)}
          </span>
        </div>

        {event.isFeatured && (
          <span className="absolute bottom-3 left-3 rounded-md bg-blue-600/90 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white">
            Featured
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5 text-violet-300 font-medium">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(event.date)} • {event.startTime}
          </span>
          {event.averageRating > 0 && (
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Star className="h-3.5 w-3.5 fill-amber-300" />
              {event.averageRating}
            </span>
          )}
        </div>

        <h3 className="mt-2.5 text-lg font-bold text-white line-clamp-1 group-hover:text-violet-300 transition">
          {event.title}
        </h3>

        <p className="mt-1.5 text-sm text-slate-400 line-clamp-2 flex-1">
          {event.description}
        </p>

        <div className="mt-4 pt-4 border-t border-white/10 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5 truncate max-w-[65%]">
              <MapPin className="h-3.5 w-3.5 text-blue-400 shrink-0" />
              <span className="truncate">{event.location}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              {availableSeats} left
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="h-1.5 flex-1 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500"
                style={{ width: `${100 - seatsPercent}%` }}
              />
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-violet-300 group-hover:text-white transition">
              View <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
};
