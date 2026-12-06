import { Component } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { Button, Card } from './ui';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-bg flex items-center justify-center p-6">
          <Card className="max-w-md w-full p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-danger/15 border border-danger/30 text-danger flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-lg font-bold text-text mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-muted mb-6">
              An unexpected error occurred in the interface. Reload the page to
              continue.
            </p>
            <Button
              variant="primary"
              leftIcon={RotateCw}
              onClick={() => window.location.reload()}
            >
              Reload App
            </Button>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
