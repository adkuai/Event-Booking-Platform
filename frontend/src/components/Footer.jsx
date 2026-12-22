import { Link } from 'react-router-dom';
import { CalendarCheck2, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <CalendarCheck2 className="h-4 w-4" />
              </span>
              <span className="font-display text-base font-bold tracking-tight">
                Event Booking Platform
              </span>
            </Link>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-500">
              Modern full-stack event discovery and ticket reservation built with React, Node.js,
              Express, and MongoDB featuring OTP verification and role-based security.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
            <Link to="/" className="hover:text-indigo-600">
              Home
            </Link>
            <Link to="/events" className="hover:text-indigo-600">
              Explore Events
            </Link>
            <Link to="/dashboard" className="hover:text-indigo-600">
              My Bookings
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              JWT &amp; OTP Secured
            </span>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-100 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Event Booking Platform. All rights reserved.</p>
          <p>Currency displayed in INR (&#8377;)</p>
        </div>
      </div>
    </footer>
  );
}
