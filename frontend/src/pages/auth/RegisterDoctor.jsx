import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Stethoscope, UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { apiErrorMessage } from '../../api/axios';

const RegisterDoctor = () => {
  const { registerDoctor } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    specialty: '',
    qualifications: '',
    bio: '',
    consultationFee: '',
    yearsOfExperience: '',
    city: '',
    area: '',
  });
  const [certificate, setCertificate] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!certificate) {
      toast.error('Please attach a certificate (PDF, JPG, or PNG) for verification');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('certificate', certificate);
      await registerDoctor(fd);
      toast.success('Application submitted! An admin will review your certificate shortly.');
      navigate('/doctor', { replace: true });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-sand-50 px-4 py-10">
      <div className="w-full max-w-lg">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2 font-display text-lg font-bold text-ink-700">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-500 text-white">
            <Stethoscope className="h-4.5 w-4.5" />
          </span>
          MediBook
        </Link>

        <div className="card p-6">
          <h1 className="font-display text-xl font-semibold text-ink-900">Join as a doctor</h1>
          <p className="mt-1 text-sm text-ink-400">
            Your profile goes live only after an admin reviews your certificate.
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Full name</label>
                <input className="input" name="name" required value={form.name} onChange={onChange} />
              </div>
              <div>
                <label className="label">Phone</label>
                <input className="input" name="phone" value={form.phone} onChange={onChange} />
              </div>
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" name="email" required value={form.email} onChange={onChange} />
            </div>
            <div>
              <label className="label">Password</label>
              <input className="input" type="password" name="password" required minLength={6} value={form.password} onChange={onChange} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Specialty</label>
                <input className="input" name="specialty" placeholder="e.g. Cardiology" required value={form.specialty} onChange={onChange} />
              </div>
              <div>
                <label className="label">Years of experience</label>
                <input className="input" type="number" min="0" name="yearsOfExperience" value={form.yearsOfExperience} onChange={onChange} />
              </div>
            </div>

            <div>
              <label className="label">Qualifications</label>
              <input className="input" name="qualifications" placeholder="e.g. MBBS, MD" required value={form.qualifications} onChange={onChange} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">City</label>
                <input className="input" name="city" placeholder="e.g. Coimbatore" required value={form.city} onChange={onChange} />
              </div>
              <div>
                <label className="label">Area / locality</label>
                <input className="input" name="area" placeholder="e.g. RS Puram" value={form.area} onChange={onChange} />
              </div>
            </div>
            <p className="-mt-2 text-xs text-ink-400">
              Helps patients searching by location find you — no map needed, just type it in.
            </p>

            <div>
              <label className="label">Short bio</label>
              <textarea className="input" rows={3} name="bio" value={form.bio} onChange={onChange} />
            </div>

            <div>
              <label className="label">Your consultation fee (₹)</label>
              <input
                className="input"
                type="number"
                min="0"
                name="consultationFee"
                required
                value={form.consultationFee}
                onChange={onChange}
              />
              <p className="mt-1 text-xs text-ink-400">
                The platform adds its commission on top — patients will see one all-inclusive price.
              </p>
            </div>

            <div>
              <label className="label">Certificate (PDF, JPG, or PNG)</label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-ink-200 bg-sand-50 px-4 py-6 text-sm text-ink-500 hover:border-ink-300">
                <UploadCloud className="h-4 w-4" />
                {certificate ? certificate.name : 'Click to choose a file'}
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setCertificate(e.target.files[0])}
                />
              </label>
            </div>

            <button className="btn-primary w-full" type="submit" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit application'}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-sm text-ink-400">
          Already have an account? <Link to="/login" className="font-medium text-ink-700">Log in</Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterDoctor;
