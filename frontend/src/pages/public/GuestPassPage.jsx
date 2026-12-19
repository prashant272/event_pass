import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Calendar,
  Clock,
  MapPin,
  Building2,
  Phone,
  Users,
  Armchair,
  AlertTriangle,
  RefreshCw,
  Loader2,
  Globe,
  ShieldCheck,
  Layers,
} from 'lucide-react';
import { publicApi } from '../../services/api';

export default function GuestPassPage() {
  const navigate = useNavigate();
  const [passes, setPasses] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = sessionStorage.getItem('guestToken');
    if (!token) {
      navigate('/register');
      return;
    }

    publicApi
      .getPass(token)
      .then((res) => {
        const list = res.data.passes && res.data.passes.length > 0 ? res.data.passes : [res.data.pass];
        setPasses(list);
      })
      .catch(() => {
        toast.error('Session expired. Please look up your pass again.');
        sessionStorage.removeItem('guestToken');
        navigate('/register');
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  const pass = passes[activeIndex];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <Loader2 className="w-8 h-8 animate-spin text-blue-700" />
      </div>
    );
  }

  if (!pass) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-100 to-indigo-100 py-6 px-4 flex flex-col items-center justify-center">
      {passes.length > 1 && (
        <div className="w-full max-w-md mb-3 bg-white/90 backdrop-blur-sm rounded-2xl p-2 shadow-sm border border-slate-200 flex items-center gap-2 overflow-x-auto">
          {passes.map((p, idx) => (
            <button
              key={p.guestId}
              onClick={() => setActiveIndex(idx)}
              className={`flex-1 min-w-[120px] py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer ${
                idx === activeIndex
                  ? 'bg-[#0a2a6c] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Pass {idx + 1}: {p.guestId}
            </button>
          ))}
        </div>
      )}
      <div className="w-full max-w-md bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-slate-200/80 relative">
        {/* Top Royal Blue & Gold Header */}
        <div className="bg-gradient-to-br from-[#0a2a6c] via-[#0e3a8c] to-[#174ea6] p-6 pb-8 text-white relative overflow-hidden">
          {/* Subtle decorative circle */}
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />

          {/* Top Bar: Event Logo + Name & Guest ID */}
          <div className="flex items-start justify-between gap-2 relative z-10">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-300 shrink-0">
                <Globe className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-200 leading-tight max-w-[160px]">
                {pass.event?.name || 'Official Event Pass'}
              </p>
            </div>
            <span className="font-mono text-[11px] font-semibold bg-white/10 border border-white/25 px-3 py-1 rounded-full whitespace-nowrap">
              GUEST ID: {pass.guestId}
            </span>
          </div>

          {/* Status Pill & People Count */}
          <div className="mt-5 flex flex-wrap items-center gap-2 relative z-10">
            <span className="inline-flex items-center gap-1.5 bg-emerald-500 text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {pass.status.replace('_', ' ')}
            </span>
            {pass.numberOfPeople > 1 && (
              <span className="inline-flex items-center gap-1 bg-amber-400 text-slate-900 px-3 py-1 rounded-full text-xs font-bold shadow-sm">
                <Users className="w-3.5 h-3.5" />
                {pass.numberOfPeople} People
              </span>
            )}
          </div>

          {pass.passNumbers?.length > 1 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5 relative z-10">
              {pass.passNumbers.map((pn) => (
                <span key={pn} className="font-mono text-[11px] bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-md">
                  {pn}
                </span>
              ))}
            </div>
          )}

          {/* Guest Name & Info */}
          <h1 className="text-2xl font-bold mt-3 tracking-tight relative z-10">{pass.fullName}</h1>

          <div className="mt-2.5 space-y-1.5 text-sm text-blue-100 relative z-10">
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{pass.mobileMasked}</span>
            </div>
            {pass.attendeeName && (
              <div className="flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>
                  Attending: <strong className="text-white">{pass.attendeeName}</strong> ({pass.attendeeMobile})
                </span>
              </div>
            )}
            {(pass.company || pass.designation) && (
              <div className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>
                  {[pass.designation, pass.company].filter(Boolean).join(' • ')}
                </span>
              </div>
            )}
            {pass.awardCategory && (
              <div className="pt-1">
                <span className="inline-flex items-center gap-1.5 bg-amber-400/20 border border-amber-300/40 text-amber-200 px-3 py-1 rounded-full text-xs font-semibold">
                  🏆 Award Category: {pass.awardCategory}
                </span>
              </div>
            )}
          </div>

          {/* Gold Curved Bottom Accent */}
          <div className="absolute bottom-0 left-0 right-0 h-3 bg-gradient-to-r from-amber-500 via-amber-300 to-amber-500 rounded-t-[100%]" />
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 bg-white">
          {/* Payment & Table Assignment Card */}
          {pass.paymentStatus === 'due' ? (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 shadow-sm space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                Payment Due
              </p>
              <p className="text-sm font-semibold text-red-900">
                Please pay your outstanding balance.
              </p>
            </div>
          ) : (
            <div className="bg-gradient-to-br from-amber-50 via-orange-50/50 to-amber-100/60 border border-amber-200/80 rounded-2xl p-4 shadow-sm">
              {pass.table ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-700 shrink-0">
                      <Armchair className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800/70">
                        Your Table
                      </p>
                      <p className="text-xs font-medium text-slate-600">Table No.</p>
                      <p className="text-3xl font-extrabold text-[#0a2a6c] leading-none mt-0.5">
                        {pass.table.tableNumber}
                      </p>
                    </div>
                  </div>

                  <div className="text-right space-y-1.5">
                    <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                      <CheckCircle2 className="w-3 h-3" />
                      Paid • Assigned
                    </span>
                    <div className="flex items-center justify-end gap-1 text-xs font-medium text-slate-700">
                      <Layers className="w-3.5 h-3.5 text-amber-600" />
                      <span>{pass.table.blockOrHall}</span>
                    </div>
                    {pass.seatingInfo && (
                      <p className="text-[11px] text-slate-500">{pass.seatingInfo}</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Armchair className="w-6 h-6 text-amber-600 shrink-0" />
                    <div>
                      <p className="text-xs font-bold uppercase text-amber-800">Table Pending</p>
                      <p className="text-xs text-slate-600">Please check with the registration desk.</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                    <CheckCircle2 className="w-3 h-3" />
                    Paid
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Event Details */}
          {pass.event && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0a2a6c] border-b border-slate-100 pb-2">
                <Calendar className="w-4 h-4 text-blue-700" />
                <span>Event Details</span>
              </div>
              <div className="space-y-2 text-sm text-slate-700 pt-1">
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-blue-700 shrink-0" />
                  <span className="font-semibold text-slate-900">{pass.event.name}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>
                    {pass.event.date} &nbsp;|&nbsp; {pass.event.time}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>{pass.event.venue}</span>
                </div>
              </div>
            </div>
          )}

          {/* Custom Fields */}
          {pass.customFields && Object.keys(pass.customFields).length > 0 && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(pass.customFields).map(([k, v]) => (
                <div key={k} className="bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                  <p className="text-slate-400 capitalize">{k}</p>
                  <p className="font-semibold text-slate-800 mt-0.5">{v}</p>
                </div>
              ))}
            </div>
          )}

          {/* Instructions Banner */}
          {pass.event?.additionalInstructions && (
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200/80 rounded-2xl p-3.5 text-xs text-amber-950">
              <div className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-3.5 h-3.5" />
              </div>
              <p className="leading-relaxed">{pass.event.additionalInstructions}</p>
            </div>
          )}

          {/* Verified Badge & Switch Button */}
          <div className="pt-2 space-y-3">
            <div className="flex items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-1 rounded-full text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Digital Pass Verified
              </span>
            </div>

            <button
              onClick={() => {
                sessionStorage.removeItem('guestToken');
                navigate('/register');
              }}
              className="w-full py-2.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-blue-700" />
              <span>Switch Guest / Exit Pass</span>
            </button>
          </div>
        </div>

        {/* Bottom Royal Blue & Gold Strip */}
        <div className="h-3 bg-gradient-to-r from-[#0a2a6c] via-amber-400 to-[#0a2a6c]" />
      </div>
    </div>
  );
}
