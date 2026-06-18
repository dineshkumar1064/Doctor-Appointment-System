import { useEffect, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { apiErrorMessage, ASSET_BASE } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';
import StatusBadge from '../../components/StatusBadge';

const DoctorProfileEditor = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/doctor/me/profile');
      setProfile(data);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onChange = (e) => setProfile((p) => ({ ...p, [e.target.name]: e.target.value }));

  const onLocationChange = (e) =>
    setProfile((p) => ({ ...p, location: { ...p.location, [e.target.name]: e.target.value } }));

  const onSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { specialty, qualifications, bio, consultationFee, yearsOfExperience, location } = profile;
      const { data } = await api.put('/doctor/me/profile', {
        specialty,
        qualifications,
        bio,
        consultationFee,
        yearsOfExperience,
        city: location?.city || '',
        area: location?.area || '',
      });
      setProfile((p) => ({ ...p, ...data }));
      toast.success('Profile updated');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onPhotoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const { data } = await api.post('/doctor/me/photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setProfile((p) => ({ ...p, photoUrl: data.photoUrl }));
      toast.success('Photo updated');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const toggleAccepting = async () => {
    try {
      const { data } = await api.put('/doctor/me/accepting', { isAcceptingBookings: !profile.isAcceptingBookings });
      setProfile((p) => ({ ...p, isAcceptingBookings: data.isAcceptingBookings }));
      toast.success(data.isAcceptingBookings ? 'Now accepting new bookings' : 'Paused new bookings');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  if (loading) return <Layout><LoadingScreen /></Layout>;
  if (!profile) return null;

  return (
    <Layout>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-ink-900">Your profile</h1>
        <StatusBadge status={profile.approvalStatus} />
      </div>

      <div className="card mt-6 flex items-center gap-4 p-6">
        {profile.photoUrl ? (
          <img src={`${ASSET_BASE}${profile.photoUrl}`} alt="" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-ink-100 font-display text-xl font-semibold text-ink-600">
            {profile.user?.name?.charAt(0)}
          </div>
        )}
        <div>
          <label className="btn-outline cursor-pointer">
            <UploadCloud className="h-4 w-4" />
            {uploadingPhoto ? 'Uploading…' : 'Change photo'}
            <input type="file" accept="image/*" className="hidden" onChange={onPhotoChange} disabled={uploadingPhoto} />
          </label>
        </div>

        {profile.approvalStatus === 'approved' && (
          <div className="ml-auto flex items-center gap-3">
            <span className="text-sm text-ink-500">Accepting new bookings</span>
            <button
              onClick={toggleAccepting}
              className={`relative h-6 w-11 rounded-full transition-colors ${profile.isAcceptingBookings ? 'bg-ink-500' : 'bg-ink-200'}`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  profile.isAcceptingBookings ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        )}
      </div>

      <form onSubmit={onSave} className="card mt-6 space-y-4 p-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Specialty</label>
            <input className="input" name="specialty" value={profile.specialty} onChange={onChange} required />
          </div>
          <div>
            <label className="label">Years of experience</label>
            <input className="input" type="number" min="0" name="yearsOfExperience" value={profile.yearsOfExperience} onChange={onChange} />
          </div>
        </div>
        <div>
          <label className="label">Qualifications</label>
          <input className="input" name="qualifications" value={profile.qualifications} onChange={onChange} required />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">City</label>
            <input className="input" name="city" value={profile.location?.city || ''} onChange={onLocationChange} required />
          </div>
          <div>
            <label className="label">Area / locality</label>
            <input className="input" name="area" value={profile.location?.area || ''} onChange={onLocationChange} />
          </div>
        </div>
        <p className="-mt-2 text-xs text-ink-400">Used for the location filter and "near me" search — no map needed.</p>
        <div>
          <label className="label">Bio</label>
          <textarea className="input" rows={4} name="bio" value={profile.bio} onChange={onChange} />
        </div>
        <div>
          <label className="label">Your consultation fee (₹)</label>
          <input className="input" type="number" min="0" name="consultationFee" value={profile.consultationFee} onChange={onChange} required />
          <p className="mt-1 text-xs text-ink-400">Patients see this fee plus the platform's commission, shown as one total.</p>
        </div>
        <button className="btn-primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </Layout>
  );
};

export default DoctorProfileEditor;
