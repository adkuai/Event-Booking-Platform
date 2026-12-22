import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarPlus,
  Check,
  Clock,
  IndianRupee,
  Pencil,
  ShieldCheck,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import AnalyticsCharts from '../components/AnalyticsCharts';
import { formatCurrencyINR, formatDate, toDateInputValue } from '../utils/format';

const CATEGORIES = [
  'Technology',
  'Design',
  'Music',
  'Business',
  'Workshop',
  'Wellness',
  'Culture',
  'Sports',
];

const EMPTY_EVENT_FORM = {
  title: '',
  description: '',
  category: 'Technology',
  date: '',
  time: '10:00 AM',
  venue: '',
  city: '',
  price: 999,
  totalSeats: 100,
  imageUrl: '',
  highlightsText: '',
  status: 'active',
};

export default function AdminDashboardPage() {
  const toast = useToast();
  const [tab, setTab] = useState('analytics');

  const [analytics, setAnalytics] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [bookingFilter, setBookingFilter] = useState('pending');
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Event modal state
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT_FORM);
  const [savingEvent, setSavingEvent] = useState(false);

  // Review booking modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewAction, setReviewAction] = useState('confirmed');
  const [adminNote, setAdminNote] = useState('');
  const [reviewing, setReviewing] = useState(false);

  const loadAnalytics = useCallback(async () => {
    const { data } = await api.get('/admin/analytics');
    setAnalytics(data);
  }, []);

  const loadBookings = useCallback(async (status = bookingFilter) => {
    const { data } = await api.get('/bookings', { params: { status, limit: 50 } });
    setBookings(data.bookings || []);
  }, [bookingFilter]);

  const loadEvents = useCallback(async () => {
    const { data } = await api.get('/events', { params: { status: 'all', limit: 50 } });
    setEvents(data.events || []);
  }, []);

  const loadUsers = useCallback(async () => {
    const { data } = await api.get('/admin/users');
    setUsers(data.users || []);
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      try {
        await Promise.all([loadAnalytics(), loadBookings('pending'), loadEvents(), loadUsers()]);
      } catch (err) {
        if (active) toast.error(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [loadAnalytics, loadBookings, loadEvents, loadUsers, toast]);

  const handleFilterChange = async (nextStatus) => {
    setBookingFilter(nextStatus);
    try {
      await loadBookings(nextStatus);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openCreateEvent = () => {
    setEditingEventId(null);
    setEventForm(EMPTY_EVENT_FORM);
    setEventModalOpen(true);
  };

  const openEditEvent = (ev) => {
    setEditingEventId(ev._id);
    setEventForm({
      title: ev.title,
      description: ev.description,
      category: ev.category,
      date: toDateInputValue(ev.date),
      time: ev.time,
      venue: ev.venue,
      city: ev.city,
      price: ev.price,
      totalSeats: ev.totalSeats,
      imageUrl: ev.imageUrl || '',
      highlightsText: (ev.highlights || []).join('\n'),
      status: ev.status,
    });
    setEventModalOpen(true);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    setSavingEvent(true);
    try {
      const payload = {
        title: eventForm.title.trim(),
        description: eventForm.description.trim(),
        category: eventForm.category,
        date: eventForm.date,
        time: eventForm.time.trim(),
        venue: eventForm.venue.trim(),
        city: eventForm.city.trim(),
        price: Number(eventForm.price),
        totalSeats: Number(eventForm.totalSeats),
        imageUrl: eventForm.imageUrl.trim(),
        status: eventForm.status,
        highlights: eventForm.highlightsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .slice(0, 8),
      };

      if (editingEventId) {
        await api.put(`/events/${editingEventId}`, payload);
        toast.success('Event updated successfully.');
      } else {
        await api.post('/events', payload);
        toast.success('New event published.');
      }

      setEventModalOpen(false);
      await Promise.all([loadEvents(), loadAnalytics()]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    try {
      await api.delete(`/events/${eventId}`);
      toast.success('Event deleted.');
      await Promise.all([loadEvents(), loadAnalytics()]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openReviewModal = (booking, action) => {
    setReviewTarget(booking);
    setReviewAction(action);
    setAdminNote('');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setReviewing(true);
    try {
      await api.patch(`/bookings/${reviewTarget._id}/review`, {
        status: reviewAction,
        adminNote: adminNote.trim(),
      });
      toast.success(`Booking ${reviewAction} and email notification dispatched.`);
      setReviewTarget(null);
      await Promise.all([loadBookings(bookingFilter), loadAnalytics(), loadEvents()]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setReviewing(false);
    }
  };

  const summary = analytics?.summary || {};

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Console
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">
            Event Booking Platform Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor revenue, confirm pending ticket requests, and manage published events.
          </p>
        </div>
        <button type="button" onClick={openCreateEvent} className="btn-primary">
          <CalendarPlus className="h-4 w-4" />
          Create Event
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="no-scrollbar mt-7 flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 pb-px">
        {[
          { id: 'analytics', label: 'Analytics', icon: BarChart3 },
          {
            id: 'bookings',
            label: `Bookings${summary.pendingRequests ? ` (${summary.pendingRequests})` : ''}`,
            icon: Ticket,
          },
          { id: 'events', label: `Events (${events.length})`, icon: CalendarPlus },
          { id: 'users', label: `Members (${users.length})`, icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                active
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="mt-12">
          <LoadingSpinner label="Loading analytics & records..." />
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {/* Analytics Tab */}
          {tab === 'analytics' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="surface-card p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">Confirmed Revenue</p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <IndianRupee className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 font-display text-2xl font-extrabold text-slate-900">
                    {formatCurrencyINR(summary.totalRevenue)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {formatCurrencyINR(summary.pendingRevenue)} pending approval
                  </p>
                </div>

                <div className="surface-card p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">Confirmed Bookings</p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <Ticket className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 font-display text-2xl font-extrabold text-slate-900">
                    {summary.confirmedBookings || 0}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {summary.totalTicketsSold || 0} tickets issued
                  </p>
                </div>

                <div className="surface-card p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">Pending Requests</p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                      <Clock className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 font-display text-2xl font-extrabold text-slate-900">
                    {summary.pendingRequests || 0}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Awaiting administrator review
                  </p>
                </div>

                <div className="surface-card p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">Active Events</p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                      <Users className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 font-display text-2xl font-extrabold text-slate-900">
                    {summary.activeEvents || 0}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {summary.totalUsers || 0} registered member(s)
                  </p>
                </div>
              </div>

              <AnalyticsCharts
                monthlyTrend={analytics?.monthlyTrend || []}
                categoryBreakdown={analytics?.categoryBreakdown || []}
              />

              {/* Recent Activity */}
              <div className="surface-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Recent Booking Activity
                  </h3>
                  <button
                    type="button"
                    onClick={() => setTab('bookings')}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Manage all
                  </button>
                </div>
                <div className="no-scrollbar overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-3 font-semibold">Code</th>
                        <th className="px-6 py-3 font-semibold">Member</th>
                        <th className="px-6 py-3 font-semibold">Event</th>
                        <th className="px-6 py-3 font-semibold">Tickets</th>
                        <th className="px-6 py-3 font-semibold">Amount</th>
                        <th className="px-6 py-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(analytics?.recentBookings || []).length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                            No booking activity yet.
                          </td>
                        </tr>
                      ) : (
                        analytics.recentBookings.map((row) => (
                          <tr key={row._id} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3.5 font-mono font-bold text-slate-700">
                              {row.bookingCode}
                            </td>
                            <td className="px-6 py-3.5 font-medium text-slate-800">
                              {row.user?.name || 'Member'}
                            </td>
                            <td className="px-6 py-3.5 text-slate-600">
                              {row.event?.title || 'Event'}
                            </td>
                            <td className="px-6 py-3.5 text-slate-600">{row.quantity}</td>
                            <td className="px-6 py-3.5 font-semibold text-slate-900">
                              {formatCurrencyINR(row.totalAmount)}
                            </td>
                            <td className="px-6 py-3.5">
                              <StatusBadge status={row.status} />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* Bookings Management Tab */}
          {tab === 'bookings' && (
            <div className="space-y-4">
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
                {['pending', 'confirmed', 'rejected', 'cancelled', 'all'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleFilterChange(s)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                      bookingFilter === s
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="surface-card overflow-hidden">
                <div className="no-scrollbar overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Code</th>
                        <th className="px-5 py-3 font-semibold">Member</th>
                        <th className="px-5 py-3 font-semibold">Event</th>
                        <th className="px-5 py-3 font-semibold">Qty</th>
                        <th className="px-5 py-3 font-semibold">Total</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bookings.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-6 py-10 text-center text-slate-500">
                            No {bookingFilter === 'all' ? '' : bookingFilter} bookings found.
                          </td>
                        </tr>
                      ) : (
                        bookings.map((b) => (
                          <tr key={b._id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-4 font-mono font-bold text-slate-800">
                              {b.bookingCode}
                            </td>
                            <td className="px-5 py-4">
                              <p className="font-semibold text-slate-900">{b.user?.name}</p>
                              <p className="text-[11px] text-slate-400">{b.user?.email}</p>
                            </td>
                            <td className="px-5 py-4">
                              <p className="font-medium text-slate-800">
                                {b.event?.title || 'Event'}
                              </p>
                              {b.event?.date && (
                                <p className="text-[11px] text-slate-400">
                                  {formatDate(b.event.date)}
                                </p>
                              )}
                            </td>
                            <td className="px-5 py-4 font-semibold text-slate-700">{b.quantity}</td>
                            <td className="px-5 py-4 font-bold text-slate-900">
                              {formatCurrencyINR(b.totalAmount)}
                            </td>
                            <td className="px-5 py-4">
                              <StatusBadge status={b.status} />
                            </td>
                            <td className="px-5 py-4 text-right">
                              {b.status === 'pending' ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openReviewModal(b, 'confirmed')}
                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openReviewModal(b, 'rejected')}
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Reject
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400">Reviewed</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Events Management Tab */}
          {tab === 'events' && (
            <div className="surface-card overflow-hidden">
              <div className="no-scrollbar overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Event</th>
                      <th className="px-5 py-3 font-semibold">Category</th>
                      <th className="px-5 py-3 font-semibold">Date</th>
                      <th className="px-5 py-3 font-semibold">Price</th>
                      <th className="px-5 py-3 font-semibold">Seats</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {events.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-10 text-center text-slate-500">
                          No events created yet. Click &ldquo;Create Event&rdquo; to publish one.
                        </td>
                      </tr>
                    ) : (
                      events.map((ev) => (
                        <tr key={ev._id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-900">{ev.title}</p>
                            <p className="text-[11px] text-slate-400">
                              {ev.venue}, {ev.city}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-slate-600">{ev.category}</td>
                          <td className="px-5 py-4 text-slate-600">{formatDate(ev.date)}</td>
                          <td className="px-5 py-4 font-semibold text-slate-900">
                            {formatCurrencyINR(ev.price)}
                          </td>
                          <td className="px-5 py-4 text-slate-700">
                            {ev.availableSeats} / {ev.totalSeats}
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge status={ev.status} />
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditEvent(ev)}
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                                aria-label="Edit event"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteEvent(ev._id)}
                                className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                                aria-label="Delete event"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Members Tab */}
          {tab === 'users' && (
            <div className="surface-card overflow-hidden">
              <div className="no-scrollbar overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Name</th>
                      <th className="px-5 py-3 font-semibold">Email</th>
                      <th className="px-5 py-3 font-semibold">Role</th>
                      <th className="px-5 py-3 font-semibold">Verified</th>
                      <th className="px-5 py-3 font-semibold">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-semibold text-slate-900">{u.name}</td>
                        <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                        <td className="px-5 py-3.5">
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-indigo-700">
                            {u.role}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          {u.isVerified ? (
                            <span className="font-semibold text-emerald-600">Verified</span>
                          ) : (
                            <span className="font-medium text-amber-600">Pending</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-slate-500">{formatDate(u.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Event Modal */}
      <Modal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title={editingEventId ? 'Edit Event' : 'Create New Event'}
        subtitle="Provide accurate schedule, pricing in INR, and seat capacity."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Event Title</label>
              <input
                type="text"
                required
                minLength={3}
                value={eventForm.title}
                onChange={(e) => setEventForm((f) => ({ ...f, title: e.target.value }))}
                className="input-field"
                placeholder="e.g., Annual Design Forum 2027"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={eventForm.category}
                onChange={(e) => setEventForm((f) => ({ ...f, category: e.target.value }))}
                className="input-field"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={eventForm.status}
                onChange={(e) => setEventForm((f) => ({ ...f, status: e.target.value }))}
                className="input-field"
              >
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Date</label>
              <input
                type="date"
                required
                value={eventForm.date}
                onChange={(e) => setEventForm((f) => ({ ...f, date: e.target.value }))}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Time</label>
              <input
                type="text"
                required
                value={eventForm.time}
                onChange={(e) => setEventForm((f) => ({ ...f, time: e.target.value }))}
                className="input-field"
                placeholder="10:00 AM"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Venue</label>
              <input
                type="text"
                required
                value={eventForm.venue}
                onChange={(e) => setEventForm((f) => ({ ...f, venue: e.target.value }))}
                className="input-field"
                placeholder="Main Auditorium"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">City</label>
              <input
                type="text"
                required
                value={eventForm.city}
                onChange={(e) => setEventForm((f) => ({ ...f, city: e.target.value }))}
                className="input-field"
                placeholder="Bengaluru"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Price (INR &#8377;)
              </label>
              <input
                type="number"
                required
                min={0}
                max={1000000}
                value={eventForm.price}
                onChange={(e) => setEventForm((f) => ({ ...f, price: e.target.value }))}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Total Seats</label>
              <input
                type="number"
                required
                min={1}
                max={50000}
                value={eventForm.totalSeats}
                onChange={(e) => setEventForm((f) => ({ ...f, totalSeats: e.target.value }))}
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Cover Image URL (Optional, https:// only)
              </label>
              <input
                type="url"
                value={eventForm.imageUrl}
                onChange={(e) => setEventForm((f) => ({ ...f, imageUrl: e.target.value }))}
                className="input-field"
                placeholder="Leave blank to use built-in light editorial artwork"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
              <textarea
                rows={4}
                required
                minLength={15}
                value={eventForm.description}
                onChange={(e) => setEventForm((f) => ({ ...f, description: e.target.value }))}
                className="input-field"
                placeholder="Describe what attendees can expect..."
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Highlights (one per line, optional)
              </label>
              <textarea
                rows={3}
                value={eventForm.highlightsText}
                onChange={(e) => setEventForm((f) => ({ ...f, highlightsText: e.target.value }))}
                className="input-field"
                placeholder={'Keynote sessions\nNetworking lounge\nCertificate included'}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEventModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={savingEvent} className="btn-primary">
              {savingEvent
                ? 'Saving...'
                : editingEventId
                ? 'Update Event'
                : 'Publish Event'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Booking Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={reviewAction === 'confirmed' ? 'Confirm Booking Request' : 'Reject Booking Request'}
        subtitle={
          reviewTarget
            ? `${reviewTarget.bookingCode} · ${reviewTarget.user?.name} (${reviewTarget.quantity} ticket${
                reviewTarget.quantity > 1 ? 's' : ''
              })`
            : ''
        }
      >
        {reviewTarget && (
          <form onSubmit={handleSubmitReview} className="space-y-4">
            <p className="text-xs leading-relaxed text-slate-600">
              {reviewAction === 'confirmed'
                ? 'Approving this request marks revenue as confirmed and emails the booking pass to the member.'
                : 'Rejecting this request immediately restores reserved seats back to the event inventory and notifies the member.'}
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Note for Member (optional)
              </label>
              <textarea
                rows={3}
                maxLength={300}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                className="input-field"
                placeholder={
                  reviewAction === 'confirmed'
                    ? 'e.g., Check-in opens 30 minutes prior to start.'
                    : 'e.g., Payment reference could not be verified.'
                }
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reviewing}
                className={reviewAction === 'confirmed' ? 'btn-primary' : 'btn-danger'}
              >
                {reviewing
                  ? 'Processing...'
                  : reviewAction === 'confirmed'
                  ? 'Confirm & Send Email'
                  : 'Reject & Release Seats'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
