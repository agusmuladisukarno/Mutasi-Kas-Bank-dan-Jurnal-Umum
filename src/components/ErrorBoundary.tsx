import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    // If it's a benign database closing or hidden error, don't break the UI
    const msg = (error?.message || error?.name || String(error || '')).toLowerCase();
    if (
      msg.includes('database is closing') ||
      msg.includes('connection is closing') ||
      msg.includes('hidden') ||
      msg.includes('closing/hidden') ||
      msg.includes('indexeddb')
    ) {
      return { hasError: false, error: null };
    }
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const msg = (error?.message || error?.name || String(error || '')).toLowerCase();
    if (
      msg.includes('database is closing') ||
      msg.includes('connection is closing') ||
      msg.includes('hidden') ||
      msg.includes('closing/hidden') ||
      msg.includes('indexeddb')
    ) {
      console.warn('ErrorBoundary suppressed benign database closing/hidden error:', error);
      return;
    }
    console.error('Uncaught error in application:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 text-white">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-4 border border-rose-500/30">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-100 mb-2">Terjadi Gangguan Sementara</h2>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              Aplikasi mendeteksi gangguan koneksi atau sesi. Seluruh data transaksi lokal Anda tetap tersimpan aman.
            </p>
            <button
              onClick={this.handleReload}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

