import { useState, useEffect } from 'react';
import { Users, Armchair, QrCode, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/api';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .getDashboard()
      .then((res) => setData(res.data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const cards = [
    { label: 'Total Registered Guests', value: stats.totalGuests || 0, icon: Users, color: 'bg-blue-50 text-blue-600' },
    { label: 'Total QR Scans', value: stats.totalScans || 0, icon: QrCode, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Assigned to Tables', value: stats.assignedGuests || 0, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Unassigned Guests', value: stats.unassignedGuests || 0, icon: Clock, color: 'bg-amber-50 text-amber-600' },
    { label: 'Active Tables', value: stats.totalTables || 0, icon: Armchair, color: 'bg-purple-50 text-purple-600' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
        <p className="text-sm text-slate-500">Real-time guest registrations, QR scans & seating summary</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.color}`}>
                <c.icon className="w-5 h-5" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-3">{c.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Registrations (Last 7 Days)</h2>
          <div className="h-64">
            {data?.dailyRegistrations?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.dailyRegistrations}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No registration data yet
              </div>
            )}
          </div>
        </div>

        {/* Recent Registrations */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Recent Registrations</h2>
          <div className="space-y-3">
            {data?.recentGuests?.length > 0 ? (
              data.recentGuests.map((g) => (
                <div key={g._id} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{g.fullName}</p>
                    <p className="text-xs text-slate-400">{g.mobile}</p>
                  </div>
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                    {g.tableId ? `Table ${g.tableId.tableNumber}` : 'Unassigned'}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No guests registered yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
