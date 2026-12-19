import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  Search,
  Plus,
  Upload,
  Download,
  Edit2,
  Trash2,
  Armchair,
  X,
  Loader2,
  FileSpreadsheet,
} from 'lucide-react';
import { adminApi } from '../../services/api';

export default function GuestsPage() {
  const [guests, setGuests] = useState([]);
  const [tables, setTables] = useState([]);
  const [customFields, setCustomFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState(null);
  const [form, setForm] = useState({
    guestId: '',
    numberOfPeople: 1,
    passNumbers: [''],
    fullName: '',
    mobile: '',
    email: '',
    company: '',
    designation: '',
    tableId: '',
    seatingInfo: '',
    awardCategory: '',
    paymentStatus: 'paid',
    dueAmount: 0,
    status: 'registered',
    customFields: {},
  });

  // Excel Mapping state
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [excelHeaders, setExcelHeaders] = useState([]);
  const [excelRows, setExcelRows] = useState([]);
  const [columnMap, setColumnMap] = useState({});
  const [importing, setImporting] = useState(false);

  const fileInputRef = useRef(null);

  const fetchGuests = async () => {
    setLoading(true);
    try {
      const [gRes, tRes, sRes] = await Promise.all([
        adminApi.getGuests({ search, status: statusFilter }),
        adminApi.getTables(),
        adminApi.getSettings(),
      ]);
      setGuests(gRes.data.data || []);
      setTables(tRes.data.data || []);
      setCustomFields((sRes.data.data?.customFields || []).filter((f) => f.visible));
    } catch {
      toast.error('Failed to load guests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchGuests, 250);
    return () => clearTimeout(timer);
  }, [search, statusFilter]);

  const openAddModal = () => {
    setEditingGuest(null);
    setForm({
      guestId: '',
      numberOfPeople: 1,
      passNumbers: [''],
      fullName: '',
      mobile: '',
      email: '',
      company: '',
      designation: '',
      tableId: '',
      seatingInfo: '',
      awardCategory: '',
      paymentStatus: 'paid',
      dueAmount: 0,
      status: 'registered',
      customFields: {},
    });
    setModalOpen(true);
  };

  const openEditModal = (g) => {
    setEditingGuest(g);
    const count = g.numberOfPeople || 1;
    const pNums = g.passNumbers?.length ? [...g.passNumbers] : [g.guestId || ''];
    while (pNums.length < count) pNums.push('');
    setForm({
      guestId: g.guestId || '',
      numberOfPeople: count,
      passNumbers: pNums,
      fullName: g.fullName || '',
      mobile: g.mobile || '',
      email: g.email || '',
      company: g.company || '',
      designation: g.designation || '',
      tableId: g.tableId?._id || '',
      seatingInfo: g.seatingInfo || '',
      awardCategory: g.awardCategory || '',
      paymentStatus: g.paymentStatus || 'paid',
      dueAmount: g.dueAmount || 0,
      status: g.status || 'registered',
      customFields: g.customFields || {},
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, tableId: form.tableId || null };
      if (editingGuest) {
        await adminApi.updateGuest(editingGuest._id, payload);
        toast.success('Guest updated');
      } else {
        await adminApi.createGuest(payload);
        toast.success('Guest added');
      }
      setModalOpen(false);
      fetchGuests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this guest record?')) return;
    try {
      await adminApi.deleteGuest(id);
      toast.success('Guest deleted');
      fetchGuests();
    } catch {
      toast.error('Failed to delete guest');
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await adminApi.previewImport(fd);
      const headers = res.data.headers || [];
      setExcelHeaders(headers);
      setExcelRows(res.data.rows || []);

      // Auto-guess mappings
      const guess = (keywords) =>
        headers.find((h) => keywords.some((k) => h.toLowerCase().includes(k))) || '';

      const initialMap = {
        guestId: guess(['pass', 'guest id', 'guestid', 'id']),
        fullName: guess(['name', 'full name']),
        mobile: guess(['mobile', 'phone', 'contact']),
        email: guess(['email', 'mail']),
        company: guess(['company', 'org']),
        designation: guess(['designation', 'role', 'title']),
        seatingInfo: guess(['seating', 'seat', 'note']),
      };
      customFields.forEach((cf) => {
        initialMap[`custom_${cf.key}`] = guess([cf.label.toLowerCase(), cf.key.toLowerCase()]);
      });

      setColumnMap(initialMap);
      setImportModalOpen(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to read Excel file');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!columnMap.fullName || !columnMap.mobile) {
      return toast.error('Please map both Full Name and Mobile columns');
    }
    setImporting(true);
    try {
      const mappedGuests = excelRows.map((row) => {
        const cfObj = {};
        customFields.forEach((cf) => {
          const col = columnMap[`custom_${cf.key}`];
          if (col && row[col] !== undefined) cfObj[cf.key] = String(row[col]);
        });
        return {
          guestId: columnMap.guestId ? row[columnMap.guestId] : '',
          fullName: row[columnMap.fullName],
          mobile: row[columnMap.mobile],
          email: columnMap.email ? row[columnMap.email] : '',
          company: columnMap.company ? row[columnMap.company] : '',
          designation: columnMap.designation ? row[columnMap.designation] : '',
          seatingInfo: columnMap.seatingInfo ? row[columnMap.seatingInfo] : '',
          customFields: cfObj,
        };
      });

      const res = await adminApi.importGuestsMapped(mappedGuests);
      toast.success(res.data.message);
      setImportModalOpen(false);
      fetchGuests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const handleExport = async () => {
    try {
      const res = await adminApi.exportGuests();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'guests-report.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      toast.error('Export failed');
    }
  };

  const mappingFields = [
    { key: 'guestId', label: 'Pass No (Optional)' },
    { key: 'fullName', label: 'Full Name *' },
    { key: 'mobile', label: 'Mobile *' },
    { key: 'email', label: 'Email' },
    { key: 'company', label: 'Company' },
    { key: 'designation', label: 'Designation' },
    { key: 'seatingInfo', label: 'Seating Notes' },
    ...customFields.map((cf) => ({ key: `custom_${cf.key}`, label: cf.label })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Guest Management</h1>
          <p className="text-sm text-slate-500">Manage registered guests, Pass IDs, table assignments & Excel/CSV imports</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Import Excel
          </button>
          <button
            onClick={handleExport}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          <button
            onClick={openAddModal}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Guest
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by name, mobile, email, company or Pass No..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white outline-none"
        >
          <option value="">All Statuses</option>
          <option value="registered">Registered</option>
          <option value="checked_in">Checked In</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3.5">Guest / Pass No</th>
                <th className="px-5 py-3.5">Mobile / Email</th>
                <th className="px-5 py-3.5">Company</th>
                <th className="px-5 py-3.5">Table</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : guests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No guests found
                  </td>
                </tr>
              ) : (
                guests.map((g) => (
                  <tr key={g._id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{g.fullName}</p>
                      <p className="text-xs font-mono text-blue-600">{g.guestId}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-slate-800">{g.mobile}</p>
                      <p className="text-xs text-slate-400">{g.email || '—'}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-slate-800">{g.company || '—'}</p>
                      <p className="text-xs text-slate-400">{g.designation || ''}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      {g.tableId ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                          <Armchair className="w-3 h-3" />
                          {g.tableId.tableNumber}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${
                          g.status === 'checked_in'
                            ? 'bg-emerald-50 text-emerald-700'
                            : g.status === 'cancelled'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {g.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      <button
                        onClick={() => openEditModal(g)}
                        className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-blue-50 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(g._id)}
                        className="p-1.5 text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editingGuest ? 'Edit Guest' : 'Add New Guest'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">No. of People</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={form.numberOfPeople}
                    onChange={(e) => {
                      const count = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                      const nextPasses = [...(form.passNumbers || [])];
                      while (nextPasses.length < count) nextPasses.push('');
                      setForm({ ...form, numberOfPeople: count, passNumbers: nextPasses.slice(0, count) });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="col-span-2 space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Pass Numbers (Leave blank to auto-generate)
                  </label>
                  {(form.passNumbers || ['']).map((pVal, idx) => (
                    <input
                      key={idx}
                      value={pVal}
                      onChange={(e) => {
                        const updated = [...form.passNumbers];
                        updated[idx] = e.target.value;
                        setForm({ ...form, passNumbers: updated, guestId: updated[0] || '' });
                      }}
                      placeholder={`Pass No ${idx + 1} (e.g. PASS-10${idx + 1})`}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mobile *</label>
                  <input
                    required
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Company</label>
                  <input
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Designation</label>
                  <input
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assign Table</label>
                  <select
                    value={form.tableId}
                    onChange={(e) => setForm({ ...form, tableId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white outline-none"
                  >
                    <option value="">Unassigned</option>
                    {tables.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.tableNumber} ({t.occupiedCount}/{t.capacity}) - {t.blockOrHall}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white outline-none"
                  >
                    <option value="registered">Registered</option>
                    <option value="checked_in">Checked In</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Seating Notes</label>
                <input
                  value={form.seatingInfo}
                  onChange={(e) => setForm({ ...form, seatingInfo: e.target.value })}
                  placeholder="e.g. Seat #3, Front Row"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Award Category</label>
                <input
                  value={form.awardCategory}
                  onChange={(e) => setForm({ ...form, awardCategory: e.target.value })}
                  placeholder="e.g. Best Innovation Award, Gold Winner"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Payment Status</label>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white outline-none"
                  >
                    <option value="paid">Paid</option>
                    <option value="due">Due</option>
                  </select>
                </div>
                {form.paymentStatus === 'due' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Due Amount (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={form.dueAmount}
                      onChange={(e) => setForm({ ...form, dueAmount: Number(e.target.value) || 0 })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
              </div>

              {/* Dynamic Custom Fields from Settings */}
              {customFields.map((cf) => (
                <div key={cf.key}>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {cf.label} {cf.required && '*'}
                  </label>
                  {cf.type === 'select' ? (
                    <select
                      required={cf.required}
                      value={form.customFields?.[cf.key] || ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          customFields: { ...form.customFields, [cf.key]: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white outline-none"
                    >
                      <option value="">Select {cf.label}</option>
                      {cf.options?.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      required={cf.required}
                      value={form.customFields?.[cf.key] || ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          customFields: { ...form.customFields, [cf.key]: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  )}
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Save Guest
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Excel Column Mapping Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">Map Excel Columns</h2>
              </div>
              <button onClick={() => setImportModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Found <strong>{excelRows.length}</strong> rows. Match each field below to the corresponding column in your Excel file.
            </p>

            <div className="space-y-3">
              {mappingFields.map((mf) => (
                <div key={mf.key} className="grid grid-cols-2 items-center gap-3">
                  <label className="text-sm font-medium text-slate-700">{mf.label}</label>
                  <select
                    value={columnMap[mf.key] || ''}
                    onChange={(e) => setColumnMap({ ...columnMap, [mf.key]: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white outline-none"
                  >
                    <option value="">-- Skip / Not in Excel --</option>
                    {excelHeaders.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-5">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={handleConfirmImport}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {importing && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Import {excelRows.length} Guests</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
