import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { QrCode, Download, Printer, Save, Loader2, ExternalLink } from 'lucide-react';
import { adminApi } from '../../services/api';

export default function CommonQRPage() {
  const [qr, setQr] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [eventId, setEventId] = useState('');

  useEffect(() => {
    Promise.all([adminApi.getCommonQR(), adminApi.getEvents()])
      .then(([qrRes, evRes]) => {
        setQr(qrRes.data.qr);
        setQrDataUrl(qrRes.data.qrDataUrl || '');
        setEvents(evRes.data.data || []);
        if (qrRes.data.qr) {
          setTitle(qrRes.data.qr.title || '');
          setTargetUrl(qrRes.data.qr.targetUrl || '');
          setEventId(qrRes.data.qr.eventId?._id || '');
        }
      })
      .catch(() => toast.error('Failed to load Common QR'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminApi.updateCommonQR({ title, targetUrl, eventId });
      setQr(res.data.qr);
      setQrDataUrl(res.data.qrDataUrl);
      toast.success('Common QR updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update QR');
    } finally {
      setSaving(false);
    }
  };

  const downloadFile = async (type) => {
    try {
      const res = type === 'png' ? await adminApi.downloadQRPng() : await adminApi.downloadQRPdf();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', type === 'png' ? 'event-common-qr.png' : 'event-qr-sticker.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      toast.error(`Failed to download ${type.toUpperCase()}`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Single Common QR Code</h1>
        <p className="text-sm text-slate-500">
          One permanent QR code sticker for all physical guest passes. Scanning opens the registration portal.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* QR Preview Card */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col items-center text-center">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="Common Event QR" className="w-64 h-64 rounded-xl border border-slate-100 p-2" />
          ) : (
            <div className="w-64 h-64 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400">
              <QrCode className="w-16 h-16" />
            </div>
          )}

          <p className="font-semibold text-slate-900 mt-4">{qr?.title}</p>
          <p className="text-xs text-slate-500 mt-1 break-all">{qr?.targetUrl}</p>
          <div className="mt-2 inline-flex items-center gap-2 text-xs font-medium bg-blue-50 text-blue-700 px-3 py-1 rounded-full">
            <span>Total Scans: {qr?.scanCount || 0}</span>
          </div>

          <div className="grid grid-cols-3 gap-2 w-full mt-6">
            <button
              onClick={() => downloadFile('png')}
              className="flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium py-2.5 rounded-xl cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              PNG
            </button>
            <button
              onClick={() => downloadFile('pdf')}
              className="flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium py-2.5 rounded-xl cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              PDF
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium py-2.5 rounded-xl cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
          </div>
        </div>

        {/* Configuration Form */}
        <form onSubmit={handleSave} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-900">QR Configuration</h2>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">QR Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Target Registration URL</label>
            <input
              type="url"
              required
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Associated Event</label>
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
            >
              {events.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  {ev.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save & Regenerate QR</span>
          </button>

          <a
            href={targetUrl || '/register'}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-1.5 text-xs text-blue-600 hover:underline pt-2"
          >
            <span>Test Registration Page</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </form>
      </div>
    </div>
  );
}
