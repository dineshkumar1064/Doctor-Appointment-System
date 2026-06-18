const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center gap-3 rounded-xl2 border border-dashed border-ink-200 bg-white/60 px-6 py-14 text-center">
    {Icon && (
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-50 text-ink-400">
        <Icon className="h-6 w-6" />
      </div>
    )}
    <div>
      <p className="font-display text-base font-semibold text-ink-800">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-ink-400">{description}</p>}
    </div>
    {action}
  </div>
);

export default EmptyState;
