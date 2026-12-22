import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MailCheck,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import EventArtwork, { getCategoryBadgeClass } from '../components/EventArtwork';
import LoadingSpinner from '../components/LoadingSpinner';
import OtpInput from '../components/OtpInput';
import StatusBadge from '../components/StatusBadge';
import { formatCurrencyINR, formatDateLong, formatINR } from '../utils/format';

export default function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  // OTP booking steps: 'idle' -> 'otp' -> 'done'
  const [step, setStep] = useState('idle');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [createdBooking, setCreatedBooking] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const { data } = await api.get(`/events/${id}`);
        if (active) setEvent(data.event);
      } catch {
        if (active) setEvent(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleRequestOtp = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }

    setBusy(true);
    try {
      const { data } = await api.post('/bookings/request-otp', { eventId: id });
      toast.success(data.message || 'Verification code sent to your email.');
      setStep('otp');
      setOtp('');
      setCooldown(60);
      setPreviewUrl(data.previewUrl || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error('Please enter the 6-digit verification code.');
      return;
    }

    setBusy(true);
    try {
      const { data } = await api.post('/bookings', {
        eventId: id,
        quantity,
        otp,
      });
      setCreatedBooking(data.booking);
      setEvent((prev) =>
        prev ? { ...prev, availableSeats: Math.max(0, prev.availableSeats - quantity) } : prev
      );
      setStep('done');
      toast.success('Booking request submitted successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16">
        <LoadingSpinner label="Loading event details..." />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="surface-card p-12">
          <h1 className="font-display text-2xl font-bold text-slate-900">Event not found</h1>
          <p className="mt-2 text-sm text-slate-500">
            This event may have been removed or the link is incorrect.
          </p>
          <Link to="/events" className="btn-primary mt-6">
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>
        </div>
      </div>
    );
  }

  const maxOrder = Math.min(10, Math.max(1, event.availableSeats));
  const soldOut = event.availableSeats <= 0 || event.status !== 'active';
  const totalEstimate = event.price * quantity;
  const occupancy =
    event.totalSeats > 0
      ? Math.min(100, Math.round(((event.totalSeats - event.availableSeats) / event.totalSeats) * 100))
      : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all events
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Content Column */}
        <div className="space-y-6 lg:col-span-8">
          <div className="surface-card overflow-hidden">
            <EventArtwork
              category={event.category}
              imageUrl={event.imageUrl}
              title={event.title}
              className="h-64 sm:h-80"
            />
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex rounded-full border px-3 py-0.5 text-xs font-semibold ${getCategoryBadgeClass(
                    event.category
                  )}`}
                >
                  {event.category}
                </span>
                <StatusBadge status={event.status} />
              </div>

              <h1 className="mt-4 font-display text-2xl font-extrabold text-slate-900 sm:text-4xl">
                {event.title}
              </h1>

              <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-3">
                <div className="flex items-start gap-3">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Date
                    </p>
                    <p className="text-xs font-semibold text-slate-800">
                      {formatDateLong(event.date)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Time
                    </p>
                    <p className="text-xs font-semibold text-slate-800">{event.time}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Venue
                    </p>
                    <p className="text-xs font-semibold text-slate-800">
                      {event.venue}, {event.city}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-7">
                <h2 className="font-display text-lg font-bold text-slate-900">About this event</h2>
                <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {event.description}
                </p>
              </div>

              {event.highlights?.length > 0 && (
                <div className="mt-7 border-t border-slate-100 pt-6">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    What&apos;s included
                  </h2>
                  <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {event.highlights.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5 text-xs font-medium text-slate-700"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Sticky Booking Panel */}
        <div className="lg:col-span-4">
          <div className="surface-card sticky top-24 p-6">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Ticket Price</p>
                <p className="mt-0.5 font-display text-3xl font-extrabold text-slate-900">
                  {formatINR(event.price)}
                </p>
              </div>
              <span className="text-xs font-medium text-slate-400">per seat</span>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                  <Users className="h-3.5 w-3.5 text-indigo-600" />
                  {event.availableSeats} of {event.totalSeats} seats available
                </span>
                <span className="font-semibold text-slate-500">{occupancy}% filled</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    event.availableSeats <= 0 ? 'bg-rose-400' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${Math.max(4, occupancy)}%` }}
                />
              </div>
            </div>

            {step === 'done' && createdBooking ? (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                <h3 className="mt-3 font-display text-base font-bold text-emerald-950">
                  Request Submitted!
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                  Your OTP-verified request is pending admin confirmation. Confirmation email will
                  be sent to <span className="font-semibold">{user?.email}</span>.
                </p>
                <div className="mt-4 rounded-xl border border-emerald-200 bg-white px-3 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Booking Code
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-extrabold text-indigo-700">
                    {createdBooking.bookingCode}
                  </p>
                </div>
                <Link to="/dashboard" className="btn-primary mt-5 w-full">
                  <Ticket className="h-4 w-4" />
                  View My Bookings
                </Link>
              </div>
            ) : step === 'otp' ? (
              <form onSubmit={handleConfirmBooking} className="mt-6 space-y-4">
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs text-indigo-900">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <MailCheck className="h-4 w-4 text-indigo-600" />
                    Enter verification code
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-indigo-700">
                    We sent a 6-digit code to <strong>{user?.email}</strong> to authorize{' '}
                    <strong>
                      {quantity} ticket{quantity > 1 ? 's' : ''}
                    </strong>{' '}
                    ({formatCurrencyINR(totalEstimate)}).
                  </p>
                  {previewUrl && (
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-semibold text-indigo-700 underline"
                    >
                      Open dev email preview <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <OtpInput value={otp} onChange={setOtp} disabled={busy} />

                <button
                  type="submit"
                  disabled={busy || otp.length !== 6}
                  className="btn-primary w-full"
                >
                  {busy ? 'Confirming...' : 'Verify OTP & Submit Request'}
                </button>

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setStep('idle')}
                    className="font-medium text-slate-500 hover:text-slate-700"
                  >
                    Change quantity
                  </button>
                  <button
                    type="button"
                    disabled={cooldown > 0 || busy}
                    onClick={handleRequestOtp}
                    className="font-semibold text-indigo-600 hover:text-indigo-700 disabled:text-slate-400"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-6 space-y-5">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Number of Tickets</label>
                  <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-1.5">
                    <button
                      type="button"
                      disabled={quantity <= 1 || soldOut}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-100 disabled:opacity-40"
                      aria-label="Decrease tickets"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="font-display text-lg font-bold text-slate-900">{quantity}</span>
                    <button
                      type="button"
                      disabled={quantity >= maxOrder || soldOut}
                      onClick={() => setQuantity((q) => Math.min(maxOrder, q + 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-100 disabled:opacity-40"
                      aria-label="Increase tickets"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {formatCurrencyINR(event.price)} &times; {quantity}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {formatCurrencyINR(totalEstimate)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200/80 pt-2 text-sm font-bold text-slate-900">
                    <span>Total Payable</span>
                    <span className="text-indigo-700">{formatCurrencyINR(totalEstimate)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={soldOut || busy}
                  onClick={handleRequestOtp}
                  className="btn-primary w-full !py-3"
                >
                  {soldOut
                    ? event.status !== 'active'
                      ? 'Event Unavailable'
                      : 'Sold Out'
                    : busy
                    ? 'Sending OTP...'
                    : isAuthenticated
                    ? 'Send OTP to Book'
                    : 'Sign In to Book'}
                </button>

                <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Final ticket totals are computed securely on the server, and seats are atomically
                  reserved upon OTP verification.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
