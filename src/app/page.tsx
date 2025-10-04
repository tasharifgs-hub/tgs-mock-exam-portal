'use client';

import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, isVerified, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        router.replace(isVerified ? '/dashboard' : '/verify');
      } else {
        router.replace('/login');
      }
    }
  }, [isLoading, isAuthenticated, isVerified, router]);

  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
       <div className="flex items-center space-x-4">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="space-y-2">
                <Skeleton className="h-4 w-[250px]" />
                <Skeleton className="h-4 w-[200px]" />
                <p className="text-sm text-muted-foreground">Initializing and authenticating...</p>
            </div>
        </div>
    </div>
  );
}
