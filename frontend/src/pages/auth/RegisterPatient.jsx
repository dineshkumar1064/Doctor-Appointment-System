import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Stethoscope } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { apiErrorMessage } from '../../api/axios';

const RegisterPatient = () => {
  const { registerPatient } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await registerPatient(form);
      toast.success('Account created. Welcome!');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-sand-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2 font-display text-lg font-bold text-ink-700">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-500 text-white">
            <Stethoscope className="h-4.5 w-4.5" />
          </span>
          MediBook
        </Link>

        <div className="card p-6">
          <h1 className="font-display text-xl font-semibold text-ink-900">Create your patient account</h1>
          <p className="mt-1 text-sm text-ink-400">Book appointments and keep track of your care.</p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label className="label">Full name</label>
              <input className="input" name="name" required value={form.name} onChange={onChange} />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" name="email" required value={form.email} onChange={onChange} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" name="phone" value={form.phone} onChange={onChange} />
            </div>
            <div>
              <label className="label">Password</label>
              <input className="input" type="password" name="password" required minLength={6} value={form.password} onChange={onChange} />
            </div>
            <button className="btn-primary w-full" type="submit" disabled={submitting}>
              {submitting ? 'Creating account…' : 'Create account'}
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

export default RegisterPatient;
