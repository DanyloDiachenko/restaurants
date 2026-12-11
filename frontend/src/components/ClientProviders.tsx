'use client';

import { Toaster } from 'react-hot-toast';
import AuthGuard from './AuthGuard';

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <Toaster position="top-right" />
      {children}
    </AuthGuard>
  );
}
