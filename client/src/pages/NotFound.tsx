import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/ui/States';

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper">
      <EmptyState
        pose="search"
        title="We couldn’t find that page"
        message="Gogo looked everywhere. Let’s get you back on the road."
        action={
          <Link to="/" className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">
            Back to DeliGo
          </Link>
        }
      />
    </div>
  );
}
