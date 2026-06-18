import { useEffect, useState } from 'react';
import { FileText, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { apiErrorMessage, ASSET_BASE } from '../../api/axios';
import Layout from '../../components/Layout';
import LoadingScreen from '../../components/LoadingScreen';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';

const TABS = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: '', label: 'All' },
];

const AdminDoctorApprovals = () => {
  const [tab, setTab] = useState('pending');
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/doctors', { params: tab ? { status: tab } : {} });
      setDoctors(data);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [tab]);

  const approve = async (doctorId) => {
    try {
      await api.put(`/admin/doctors/${doctorId}/approve`);
      toast.success('Doctor approved');
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const submitReject = async () => {
    setSubmitting(true);
    try {
      await api.put(`/admin/doctors/${rejectTarget._id}/reject`, { reason });
      toast.success('Doctor rejected');
      setRejectTarget(null);
      setReason('');
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout wide>
      <h1 className="font-display text-2xl font-bold text-ink-900">Doctor approvals</h1>

      <div className="mt-5 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              tab === t.key ? 'bg-ink-500 text-white' : 'bg-ink-50 text-ink-600 hover:bg-ink-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {loading ? (
          <LoadingScreen />
        ) : doctors.length === 0 ? (
          <EmptyState title="Nothing here" description="No doctor applications match this filter." />
        ) : (
          <div className="space-y-3">
            {doctors.map((doc) => (
              <div key={doc._id} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-display text-sm font-semibold text-ink-900">Dr. {doc.user?.name}</p>
                    <StatusBadge status={doc.approvalStatus} />
                  </div>
                  <p className="text-xs text-ink-400">{doc.user?.email} · {doc.user?.phone}</p>
                  <p className="mt-1 text-sm text-ink-600">{doc.specialty} · {doc.qualifications} · ₹{doc.consultationFee}/visit</p>
                  {doc.rejectionReason && <p className="mt-1 text-xs text-red-500">Reason: {doc.rejectionReason}</p>}
                  <a
                    href={`${ASSET_BASE}${doc.certificateUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-ink-600 hover:text-ink-800"
                  >
                    <FileText className="h-3.5 w-3.5" /> View certificate
                  </a>
                </div>
                {doc.approvalStatus === 'pending' && (
                  <div className="flex gap-2">
                    <button className="btn-primary" onClick={() => approve(doc._id)}>
                      <Check className="h-4 w-4" /> Approve
                    </button>
                    <button className="btn-outline" onClick={() => setRejectTarget(doc)}>
                      <X className="h-4 w-4" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!rejectTarget}
        title={`Reject Dr. ${rejectTarget?.user?.name}'s application?`}
        confirmLabel="Reject application"
        tone="danger"
        loading={submitting}
        onConfirm={submitReject}
        onClose={() => setRejectTarget(null)}
      >
        <textarea className="input" rows={3} placeholder="Reason (shown to the doctor)" value={reason} onChange={(e) => setReason(e.target.value)} />
      </ConfirmDialog>
    </Layout>
  );
};

export default AdminDoctorApprovals;
