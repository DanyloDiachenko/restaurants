'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/store/auth';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading, hydrate } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    const publicPaths = ['/', '/login', '/forgot-password', '/reset-password'];
    if (!loading && !user && !publicPaths.includes(pathname)) {
      router.push('/login');
    }
    if (!loading && user && pathname === '/login') {
      router.push('/dashboard');
    }
  }, [loading, user, pathname, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return <>{children}</>;
}
