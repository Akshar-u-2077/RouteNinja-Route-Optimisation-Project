import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('UI ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="card" style={{ margin: '1rem 0' }}>
          <div className="alert alert-error" style={{ marginBottom: '0.75rem' }}>
            <strong>Something went wrong while rendering this view:</strong> {this.state.message}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              if (this.props.onReset) this.props.onReset();
            }}
          >
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
