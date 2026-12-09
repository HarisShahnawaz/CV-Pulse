import { Component, Suspense } from 'react';
import { useInView } from '../../hooks/useEffectCapabilities';

export class EffectBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}

export function LazyEffect({
  children,
  fallback = null,
  rootMargin = '150px',
  className,
}) {
  const { ref, hasEntered } = useInView({ rootMargin, once: true });

  return (
    <div ref={ref} className={className}>
      {hasEntered ? (
        <EffectBoundary fallback={fallback}>
          <Suspense fallback={fallback}>{children}</Suspense>
        </EffectBoundary>
      ) : (
        fallback
      )}
    </div>
  );
}
