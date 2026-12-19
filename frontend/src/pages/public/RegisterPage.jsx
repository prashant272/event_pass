import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  Loader2,
  Globe,
  ShieldCheck,
  User,
  Phone,
  IdCard,
} from 'lucide-react';
import { publicApi } from '../../services/api';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  useEffect(() => {
    publicApi
      .getConfig()
      .then((res) => setConfig(res.data))
      .catch(() => toast.error('Unable to load event details'))
      .finally(() => setLoadingConfig(false));
  }, []);

  const onSubmitForm = async (data) => {
    setSubmitting(true);
    try {
      const res = await publicApi.registerOrLookup({
        identifier: data.identifier.trim(),
        attendeeName: data.attendeeName.trim(),
        attendeeMobile: data.attendeeMobile.trim(),
      });
      if (!res.data?.token) {
        toast.error('Please restart the backend server to apply the latest changes.');
        return;
      }
      sessionStorage.setItem('guestToken', res.data.token);
      toast.success('Pass found!');
      navigate('/pass');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Pass not found');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingConfig) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-100 p-4">
        <Loader2 className="w-8 h-8 animate-spin text-blue-700" />
      </div>
    );
  }

  const event = config?.event;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-100 to-indigo-100 py-6 px-4 flex flex-col items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-slate-200/80">
        {/* Royal Blue Header */}
        <div className="bg-gradient-to-br from-[#062056] via-[#0b3584] to-[#1552b8] p-6 pb-8 text-white relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />

          {/* Top-right Badge */}
          <div className="flex justify-end mb-3 relative z-10">
            <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              Official Event Pass
            </span>
          </div>

          {/* Event Logo + Title */}
          <div className="flex items-center gap-3.5 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-sky-400/15 border border-sky-300/30 flex items-center justify-center text-sky-300 shrink-0">
              <Globe className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-extrabold uppercase tracking-wide leading-tight">
              {event?.name || 'Event Pass Lookup'}
            </h1>
          </div>

          {/* Event Date/Time & Venue */}
          {event && (
            <div className="mt-5 grid grid-cols-2 gap-3 text-xs text-blue-100 relative z-10">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>{event.date}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>{event.time}</span>
                </div>
              </div>
              <div className="flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0 mt-0.5" />
                <span className="leading-snug">{event.venue}</span>
              </div>
            </div>
          )}

          {/* Curved Sky-Blue Wave Accent */}
          <div className="absolute bottom-0 left-0 right-0 h-3 bg-gradient-to-r from-sky-400 via-blue-400 to-sky-400 rounded-t-[100%]" />
        </div>

        {/* Form Body */}
        <div className="p-6 pt-7 bg-white">
          <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">View Your Digital Pass</h2>
            </div>
            <p className="text-sm text-slate-500 -mt-2">
              Enter your pass number or mobile number to view your assigned details.
            </p>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Pass Number or Mobile Number <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center absolute left-2.5 top-2.5">
                  <IdCard className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  placeholder="e.g. GST-XXXX or 9876543210"
                  {...register('identifier', { required: 'Pass Number or Mobile Number is required' })}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition text-sm"
                />
              </div>
              {errors.identifier && (
                <p className="text-xs text-red-500 mt-1">{errors.identifier.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Attendee Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center absolute left-2.5 top-2.5">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  placeholder="Name of person attending"
                  {...register('attendeeName', { required: 'Attendee name is required' })}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition text-sm"
                />
              </div>
              {errors.attendeeName && (
                <p className="text-xs text-red-500 mt-1">{errors.attendeeName.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Attendee Mobile Number <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center absolute left-2.5 top-2.5">
                  <Phone className="w-4 h-4" />
                </div>
                <input
                  type="tel"
                  placeholder="10-digit mobile number"
                  {...register('attendeeMobile', {
                    required: 'Attendee mobile number is required',
                    pattern: {
                      value: /^[0-9+\-\s]{10,15}$/,
                      message: 'Enter a valid 10-digit mobile number',
                    },
                  })}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition text-sm"
                />
              </div>
              {errors.attendeeMobile && (
                <p className="text-xs text-red-500 mt-1">{errors.attendeeMobile.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-800 hover:from-blue-700 hover:to-blue-900 text-white font-semibold py-3.5 rounded-full shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer mt-2"
            >
              {submitting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <span>View My Pass</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Secure & Verified Footer */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Secure &amp; Verified</span>
          </div>
        </div>
      </div>
    </div>
  );
}
