import { Component } from 'react';

/**
 * Safety net: if anything inside it crashes, show `fallback` instead of
 * letting the whole page go blank. We wrap the 3D scene with it, so a
 * graphics problem on some phone never hides the actual content.
 * (Error boundaries must be class components; that's a React rule.)
 */
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Section crashed and was replaced by a fallback:', error);
    this.props.onError?.(error);
  }

  render() {
    return this.state.hasError ? this.props.fallback ?? null : this.props.children;
  }
}
