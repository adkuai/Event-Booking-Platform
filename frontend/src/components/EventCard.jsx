import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Users } from 'lucide-react';
import EventArtwork, { getCategoryBadgeClass } from './EventArtwork';
import { formatDate, formatINR } from '../utils/format';

export default function EventCard({ event }) {
  const soldOut = event.availableSeats <= 0;
  const percentTaken =
    event.totalSeats > 0
      ? Math.min(100, Math.round(((event.totalSeats - event.availableSeats) / event.totalSeats) * 100))
      : 0;

  return (
    <Link
      to={`/events/${event._id}`}
      className="surface-card group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-elevated"
    >
      <div className="relative">
        <EventArtwork
          category={event.category}
          imageUrl={event.imageUrl}
          title={event.title}
          className="h-44"
        />
        <div className="absolute left-3.5 top-3.5">
          <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur ${getCategoryBadgeClass(
              event.category
            )}`}
          >
            {event.category}
          </span>
        </div>
        <div className="absolute right-3.5 top-3.5">
          <span className="inline-flex rounded-full border border-white/80 bg-white/95 px-2.5 py-0.5 text-xs font-bold text-slate-900 shadow-sm">
            {formatINR(event.price)}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-1 font-display text-base font-bold text-slate-900 transition-colors group-hover:text-indigo-700">
          {event.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {event.description}
        </p>

        <div className="mt-4 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span>
              {formatDate(event.date)} &middot; {event.time}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span className="truncate">
              {event.venue}, {event.city}
            </span>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-slate-500">
              <Users className="h-3 w-3" />
              {soldOut ? 'Sold out' : `${event.availableSeats} of ${event.totalSeats} seats left`}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 transition-transform group-hover:translate-x-0.5">
              Details <ArrowRight className="h-3 w-3" />
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                soldOut ? 'bg-rose-400' : 'bg-indigo-500'
              }`}
              style={{ width: `${Math.max(4, percentTaken)}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}
