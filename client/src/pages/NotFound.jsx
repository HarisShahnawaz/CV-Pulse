import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button, Card, Highlight } from '../components/ui';

export function NotFound() {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-6">
      <Card className="max-w-md w-full p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-teal-500/12 border border-teal-500/25 text-accent-text flex items-center justify-center mx-auto mb-4">
          <Compass className="w-6 h-6" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-bold text-text mb-2">
          Page <Highlight>404</Highlight>
        </h1>
        <p className="text-sm text-muted mb-6 leading-relaxed">
          That page does not exist or may have moved. Head back to your
          workspace to continue.
        </p>
        <Link to="/dashboard">
          <Button variant="primary" leftIcon={ArrowLeft}>
            Back to Dashboard
          </Button>
        </Link>
      </Card>
    </div>
  );
}
