import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Save, Plus, Trash2, Loader2 } from 'lucide-react';
import { adminApi } from '../../services/api';

export default function SettingsPage() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi
      .getSettings()
      .then((res) => setSettings(res.data.data))
      .catch(() => toast.error('Failed to load settings'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await adminApi.updateSettings(settings);
      setSettings(res.data.data);
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const addCustomField = () => {
    setSettings({
      ...settings,
      customFields: [
        ...(settings.customFields || []),
        { key: `field_${Date.now()}`, label: 'New Field', type: 'text', visible: true, required: false, options: [] },
      ],
    });
  };

  const updateField = (idx, key, val) => {
    const updated = [...settings.customFields];
    updated[idx] = { ...updated[idx], [key]: val };
    setSettings({ ...settings, customFields: updated });
  };

  const removeField = (idx) => {
    const updated = settings.customFields.filter((_, i) => i !== idx);
    setSettings({ ...settings, customFields: updated });
  };

  if (loading || !settings) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">System & Custom Fields Settings</h1>
        <p className="text-sm text-slate-500">Configure OTP verification rules and custom registration fields</p>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Security & Verification</h2>
        <label className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.requireOtpForReturning}
            onChange={(e) => setSettings({ ...settings, requireOtpForReturning: e.target.checked })}
            className="w-4 h-4 accent-blue-600"
          />
          <span>Require Mobile OTP verification for returning guests before showing pass</span>
        </label>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Custom Registration Fields</h2>
          <button
            onClick={addCustomField}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Field
          </button>
        </div>

        <div className="space-y-3">
          {settings.customFields?.map((f, idx) => (
            <div key={f.key} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center gap-3">
              <input
                value={f.label}
                onChange={(e) => updateField(idx, 'label', e.target.value)}
                placeholder="Field Label"
                className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
              />
              <select
                value={f.type}
                onChange={(e) => updateField(idx, 'type', e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm bg-white"
              >
                <option value="text">Text</option>
                <option value="select">Dropdown</option>
              </select>
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={f.visible}
                  onChange={(e) => updateField(idx, 'visible', e.target.checked)}
                />
                Visible
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={f.required}
                  onChange={(e) => updateField(idx, 'required', e.target.checked)}
                />
                Required
              </label>
              <button onClick={() => removeField(idx)} className="text-slate-400 hover:text-red-600 p-1 cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Settings
        </button>
      </div>
    </div>
  );
}
