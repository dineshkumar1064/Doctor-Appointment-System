import { Loader2 } from 'lucide-react';

const LoadingScreen = ({ label = 'Loading…' }) => (
  <div className="flex min-h-[40vh] w-full flex-col items-center justify-center gap-3 text-ink-400">
    <Loader2 className="h-6 w-6 animate-spin" />
    <p className="text-sm">{label}</p>
  </div>
);

export default LoadingScreen;
