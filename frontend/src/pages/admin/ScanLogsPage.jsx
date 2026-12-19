import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import { adminApi } from '../../services/api';

export default function ScanLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .getScanLogs()
      .then((res) => setLogs(res.data.data || []))
      .catch(() => toast.error('Failed to load scan logs'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">QR Scan & Registration History</h1>
        <p className="text-sm text-slate-500">Audit trail of Common QR scans and OTP verifications</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3.5">Date & Time</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Guest ID</th>
                <th className="px-5 py-3.5">Mobile (Masked)</th>
                <th className="px-5 py-3.5">Device</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    No scan logs yet
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l._id}>
                    <td className="px-5 py-3 text-slate-700">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3">
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 capitalize">
                        {l.scanStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">{l.guestId || '—'}</td>
                    <td className="px-5 py-3 text-slate-600">{l.mobileMasked || '—'}</td>
                    <td className="px-5 py-3 text-xs text-slate-400 max-w-xs truncate">{l.deviceInfo}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
