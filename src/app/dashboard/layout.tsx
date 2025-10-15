'use client';

import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { MobileNav } from '@/components/layout/MobileNav';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isVerified, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return; // Wait until loading is complete
    if (!isAuthenticated) {
      router.replace('/login');
    } else if (!isVerified) {
      router.replace('/verify');
    }
  }, [isAuthenticated, isVerified, isLoading, router]);

  // While loading, or if not authenticated/verified, show a full-screen loading skeleton.
  // This prevents content flashing and ensures we wait for the auth state to be resolved.
  if (isLoading || !isAuthenticated || !isVerified) {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-background">
            <div className="flex items-center space-x-4">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-[250px]" />
                    <Skeleton className="h-4 w-[200px]" />
                </div>
            </div>
      </div>
    );
  }

  // Once confirmed, render the full dashboard layout
  return (
    <div className="flex min-h-screen w-full bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col">
        <Header />
        <main className="flex-1 p-4 md:p-6 lg:p-8 pb-20 md:pb-8">{children}</main>
        <MobileNav />
      </div>
    </div>
  );
}
