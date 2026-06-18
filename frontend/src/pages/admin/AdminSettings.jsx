import { useEffect, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { apiErrorMessage, ASSET_BASE } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';

const AdminSettings = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    api
      .get('/admin/settings')
      .then(({ data }) => setSettings(data))
      .catch((err) => toast.error(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const onChange = (e) => setSettings((s) => ({ ...s, [e.target.name]: e.target.value }));

  const onSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { appName, commissionPercentage, cancellationWindowHours, refundPercentageOutsideWindow, defaultSearchRadiusKm } = settings;
      const { data } = await api.put('/admin/settings', {
        appName,
        commissionPercentage,
        cancellationWindowHours,
        refundPercentageOutsideWindow,
        defaultSearchRadiusKm,
      });
      setSettings(data);
      toast.success('Settings saved');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onLogoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append('logo', file);
      const { data } = await api.post('/admin/settings/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSettings((s) => ({ ...s, appLogoUrl: data.appLogoUrl }));
      toast.success('Logo updated');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setUploadingLogo(false);
    }
  };

  if (loading) return <Layout><LoadingScreen /></Layout>;
  if (!settings) return null;

  return (
    <Layout>
      <h1 className="font-display text-2xl font-bold text-ink-900">Platform settings</h1>

      <div className="card mt-6 flex items-center gap-4 p-6">
        {settings.appLogoUrl ? (
          <img src={`${ASSET_BASE}${settings.appLogoUrl}`} alt="App logo" className="h-14 w-14 rounded-lg object-contain" />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-ink-100 text-xs text-ink-400">No logo</div>
        )}
        <label className="btn-outline cursor-pointer">
          <UploadCloud className="h-4 w-4" />
          {uploadingLogo ? 'Uploading…' : 'Upload logo'}
          <input type="file" accept="image/*" className="hidden" onChange={onLogoChange} disabled={uploadingLogo} />
        </label>
      </div>

      <form onSubmit={onSave} className="card mt-6 space-y-4 p-6">
        <div>
          <label className="label">App name</label>
          <input className="input" name="appName" value={settings.appName} onChange={onChange} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Commission percentage</label>
            <input
              className="input"
              type="number"
              min="0"
              max="100"
              name="commissionPercentage"
              value={settings.commissionPercentage}
              onChange={onChange}
            />
            <p className="mt-1 text-xs text-ink-400">Added on top of each doctor's fee to build the patient-facing price.</p>
          </div>
          <div>
            <label className="label">Cancellation window (hours)</label>
            <input
              className="input"
              type="number"
              min="0"
              name="cancellationWindowHours"
              value={settings.cancellationWindowHours}
              onChange={onChange}
            />
            <p className="mt-1 text-xs text-ink-400">Cancellations/reschedules are blocked inside this window.</p>
          </div>
        </div>

        <div>
          <label className="label">Refund % for cancellations outside the window</label>
          <input
            className="input max-w-xs"
            type="number"
            min="0"
            max="100"
            name="refundPercentageOutsideWindow"
            value={settings.refundPercentageOutsideWindow}
            onChange={onChange}
          />
          <p className="mt-1 text-xs text-ink-400">
            Defaults to a full refund. Cancellations made within the cancellation window above never get a refund.
          </p>
        </div>

        <div>
          <label className="label">Default "near me" search radius (km)</label>
          <input
            className="input max-w-xs"
            type="number"
            min="1"
            name="defaultSearchRadiusKm"
            value={settings.defaultSearchRadiusKm}
            onChange={onChange}
          />
          <p className="mt-1 text-xs text-ink-400">
            How far GPS-based "near me" search looks for doctors around a patient by default.
          </p>
        </div>

        <button className="btn-primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save settings'}
        </button>
      </form>
    </Layout>
  );
};

export default AdminSettings;
