import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  MailCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import api from '../api/client';
import EventCard from '../components/EventCard';
import LoadingSpinner from '../components/LoadingSpinner';

const FEATURED_CATEGORIES = [
  'All',
  'Technology',
  'Design',
  'Music',
  'Business',
  'Workshop',
  'Wellness',
];

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Search,
    title: 'Discover Curated Events',
    description: 'Browse verified summits, workshops, concerts, and gatherings filtered by category or city.',
  },
  {
    step: '02',
    icon: MailCheck,
    title: 'Verify with Email OTP',
    description: 'Every registration and ticket request is protected with a single-use 6-digit email verification code.',
  },
  {
    step: '03',
    icon: CheckCircle2,
    title: 'Track Live Confirmation',
    description: 'Administrators confirm bookings promptly and send instant email passes with unique booking codes.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    async function loadEvents() {
      setLoading(true);
      try {
        const params = { limit: 6, sort: 'date_asc' };
        if (category !== 'All') params.category = category;
        const { data } = await api.get('/events', { params });
        if (active) setEvents(data.events || []);
      } catch {
        if (active) setEvents([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadEvents();
    return () => {
      active = false;
    };
  }, [category]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/events?search=${encodeURIComponent(trimmed)}` : '/events');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-mesh relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Verified Event Discovery &amp; Ticketing
            </span>
            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Reserve remarkable events with{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                confidence
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Explore upcoming conferences, design studios, music evenings, and hands-on workshops
              on a clean, light platform protected by OTP verification and instant booking updates.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mx-auto mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-elevated sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-2.5 px-3">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search events, venues, or cities..."
                  className="w-full bg-transparent py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-primary !rounded-xl shrink-0">
                Find Events
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Trust Highlights */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                HttpOnly JWT &amp; bcrypt Security
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MailCheck className="h-4 w-4 text-indigo-600" />
                6-Digit Email OTP Verification
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Ticket className="h-4 w-4 text-violet-600" />
                Atomic Seat Protection
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Events Showcase */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Upcoming Calendar
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              Featured events
            </h2>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition-colors hover:text-indigo-700"
          >
            View all events
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Category Filter Pills */}
        <div className="no-scrollbar mt-6 flex items-center gap-2 overflow-x-auto pb-1">
          {FEATURED_CATEGORIES.map((item) => {
            const active = category === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="mt-8">
            <LoadingSpinner label="Loading curated events..." />
          </div>
        ) : events.length === 0 ? (
          <div className="surface-card mt-8 p-12 text-center">
            <p className="font-display text-base font-bold text-slate-900">
              No active events in this category yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try switching categories or check back soon as new events are published.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Seamless Workflow
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              How booking works
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-6 transition-colors hover:border-indigo-200 hover:bg-indigo-50/30"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 bg-white text-indigo-600 shadow-sm">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-display text-2xl font-extrabold text-slate-200">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-8 shadow-soft sm:p-12">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                Ready to reserve your next experience?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                Create a verified account in under a minute to book events, receive instant ticket
                codes, and manage all your reservations in one clean dashboard.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/register" className="btn-primary">
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/events" className="btn-secondary">
                Browse Catalog
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
