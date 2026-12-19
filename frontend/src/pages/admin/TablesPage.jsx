import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, Users, Armchair, X, Loader2 } from 'lucide-react';
import { adminApi } from '../../services/api';

export default function TablesPage() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTableGuests, setSelectedTableGuests] = useState(null);
  const [form, setForm] = useState({ tableNumber: '', blockOrHall: 'Main Hall', capacity: 8, notes: '' });

  const fetchTables = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getTables();
      setTables(res.data.data || []);
    } catch {
      toast.error('Failed to load tables');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createTable({ ...form, capacity: Number(form.capacity) });
      toast.success('Table created');
      setModalOpen(false);
      setForm({ tableNumber: '', blockOrHall: 'Main Hall', capacity: 8, notes: '' });
      fetchTables();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create table');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this table? Assigned guests will become unassigned.')) return;
    try {
      await adminApi.deleteTable(id);
      toast.success('Table deleted');
      fetchTables();
    } catch {
      toast.error('Failed to delete table');
    }
  };

  const viewGuests = async (table) => {
    try {
      const res = await adminApi.getTableGuests(table._id);
      setSelectedTableGuests({ table, guests: res.data.data || [] });
    } catch {
      toast.error('Failed to load table guests');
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tables & Seating</h1>
          <p className="text-sm text-slate-500">Manage table capacities and view assigned guests</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Table
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tables.map((t) => {
          const pct = Math.min(100, Math.round((t.occupiedCount / t.capacity) * 100));
          const isFull = t.occupiedCount >= t.capacity;
          return (
            <div key={t._id} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Armchair className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Table {t.tableNumber}</h3>
                    <p className="text-xs text-slate-500">{t.blockOrHall}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(t._id)}
                  className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-500">Occupancy</span>
                  <span className={`font-semibold ${isFull ? 'text-red-600' : 'text-slate-800'}`}>
                    {t.occupiedCount} / {t.capacity} seats
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${isFull ? 'bg-red-500' : 'bg-blue-600'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {t.notes && <p className="text-xs text-slate-500">{t.notes}</p>}

              <button
                onClick={() => viewGuests(t)}
                className="w-full py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                View Assigned Guests
              </button>
            </div>
          );
        })}
      </div>

      {/* Add Table Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Create Table</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Table Number *</label>
                <input
                  required
                  placeholder="e.g. T-06"
                  value={form.tableNumber}
                  onChange={(e) => setForm({ ...form, tableNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Block / Hall / Section</label>
                <input
                  value={form.blockOrHall}
                  onChange={(e) => setForm({ ...form, blockOrHall: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Capacity *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm text-slate-600">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Table Guests Modal */}
      {selectedTableGuests && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Table {selectedTableGuests.table.tableNumber} Guests
              </h2>
              <button onClick={() => setSelectedTableGuests(null)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            {selectedTableGuests.guests.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">No guests assigned to this table yet.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {selectedTableGuests.guests.map((g) => (
                  <div key={g._id} className="p-3 rounded-xl bg-slate-50 flex justify-between items-center">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{g.fullName}</p>
                      <p className="text-xs text-slate-500">{g.company || g.mobile}</p>
                    </div>
                    <span className="text-xs font-mono text-slate-400">{g.guestId}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
