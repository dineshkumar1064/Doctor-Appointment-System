const STYLES = {
  // Appointment statuses
  pending_payment: 'bg-amber-50 text-amber-700',
  confirmed: 'bg-emerald-50 text-emerald-700',
  completed: 'bg-ink-100 text-ink-600',
  cancelled: 'bg-red-50 text-red-600',
  rescheduled: 'bg-sky-50 text-sky-700',
  payment_failed: 'bg-red-50 text-red-600',
  // Doctor approval statuses
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-600',
  // Payment statuses
  unpaid: 'bg-amber-50 text-amber-700',
  paid: 'bg-emerald-50 text-emerald-700',
  refunded: 'bg-sky-50 text-sky-700',
  partially_refunded: 'bg-sky-50 text-sky-700',
  failed: 'bg-red-50 text-red-600',
};

const LABELS = {
  pending_payment: 'Awaiting payment',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rescheduled: 'Rescheduled',
  payment_failed: 'Payment failed',
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Rejected',
  unpaid: 'Unpaid',
  paid: 'Paid',
  refunded: 'Refunded',
  partially_refunded: 'Partially refunded',
  failed: 'Failed',
};

const StatusBadge = ({ status }) => (
  <span className={`badge ${STYLES[status] || 'bg-ink-100 text-ink-600'}`}>
    {LABELS[status] || status}
  </span>
);

export default StatusBadge;
