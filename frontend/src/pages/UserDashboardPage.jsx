import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Ticket,
  XCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import { formatCurrencyINR, formatDate, formatDateLong } from '../utils/format';

export default function UserDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTicket, setActiveTicket] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings/my');
      setBookings(data.bookings || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId) => {
    setCancellingId(bookingId);
    try {
      const { data } = await api.patch(`/bookings/${bookingId}/cancel`);
      setBookings((prev) =>
        prev.map((item) => (item._id === bookingId ? { ...item, status: data.booking.status } : item))
      );
      toast.success('Booking request cancelled and seats released.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const totalSpent = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Personal Dashboard
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{user?.email}</p>
        </div>
        <Link to="/events" className="btn-primary">
          Browse Events
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="surface-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Confirmed Bookings</p>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-slate-900">
            {confirmedCount}
          </p>
        </div>
        <div className="surface-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Pending Requests</p>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-slate-900">
            {pendingCount}
          </p>
        </div>
        <div className="surface-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Confirmed Spend</p>
            <Ticket className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-indigo-700">
            {formatCurrencyINR(totalSpent)}
          </p>
        </div>
      </div>

      {/* Bookings List */}
      <div className="mt-8">
        <h2 className="font-display text-xl font-bold text-slate-900">My bookings</h2>

        {loading ? (
          <div className="mt-6">
            <LoadingSpinner label="Loading your bookings..." />
          </div>
        ) : bookings.length === 0 ? (
          <div className="surface-card mt-5 p-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 font-display text-base font-bold text-slate-900">
              No bookings yet
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Explore upcoming events and verify your first reservation with email OTP.
            </p>
            <Link to="/events" className="btn-primary mt-5">
              Explore Events
            </Link>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {bookings.map((booking) => {
              const ev = booking.event;
              return (
                <div
                  key={booking._id}
                  className="surface-card flex flex-col justify-between gap-4 p-5 transition-colors hover:border-slate-300 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-bold text-slate-700">
                        {booking.bookingCode}
                      </span>
                      <StatusBadge status={booking.status} />
                      {ev?.category && (
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                          {ev.category}
                        </span>
                      )}
                    </div>

                    <h3 className="truncate font-display text-lg font-bold text-slate-900">
                      {ev?.title || 'Event unavailable'}
                    </h3>

                    {ev && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                          {formatDate(ev.date)} &middot; {ev.time}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                          {ev.venue}, {ev.city}
                        </span>
                      </div>
                    )}

                    {booking.adminNote && (
                      <p className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                        <span className="font-semibold">Admin note:</span> {booking.adminNote}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-row items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <div className="sm:text-right">
                      <p className="text-[11px] font-medium text-slate-400">
                        {booking.quantity} ticket{booking.quantity > 1 ? 's' : ''}
                      </p>
                      <p className="font-display text-lg font-extrabold text-slate-900">
                        {formatCurrencyINR(booking.totalAmount)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTicket(booking)}
                        className="btn-secondary !px-3.5 !py-1.5 !text-xs"
                      >
                        View Pass
                      </button>
                      {booking.status === 'pending' && (
                        <button
                          type="button"
                          disabled={cancellingId === booking._id}
                          onClick={() => handleCancel(booking._id)}
                          className="btn-danger !px-3 !py-1.5 !text-xs"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {cancellingId === booking._id ? '...' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Digital Ticket Modal */}
      <Modal
        open={Boolean(activeTicket)}
        onClose={() => setActiveTicket(null)}
        title="Booking Pass Summary"
        subtitle="Present this booking code at the event check-in desk."
      >
        {activeTicket && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-5 text-center">
              <StatusBadge status={activeTicket.status} />
              <h4 className="mt-3 font-display text-xl font-bold text-slate-900">
                {activeTicket.event?.title || 'Event'}
              </h4>
              <p className="mt-1 text-xs text-slate-600">
                {activeTicket.event
                  ? `${formatDateLong(activeTicket.event.date)} · ${activeTicket.event.time}`
                  : ''}
              </p>
              <div className="mx-auto mt-4 max-w-xs rounded-xl border border-dashed border-indigo-300 bg-white px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Reference Code
                </p>
                <p className="mt-1 font-mono text-xl font-extrabold tracking-widest text-indigo-700">
                  {activeTicket.bookingCode}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-slate-400">Attendee</p>
                <p className="mt-0.5 font-semibold text-slate-800">{user?.name}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-slate-400">Tickets</p>
                <p className="mt-0.5 font-semibold text-slate-800">{activeTicket.quantity}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-slate-400">Venue</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {activeTicket.event
                    ? `${activeTicket.event.venue}, ${activeTicket.event.city}`
                    : 'TBD'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-slate-400">Total Amount</p>
                <p className="mt-0.5 font-bold text-indigo-700">
                  {formatCurrencyINR(activeTicket.totalAmount)}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
