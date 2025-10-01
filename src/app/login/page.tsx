'use client';

import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FcGoogle } from 'react-icons/fc';
import { useEffect } from 'react';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);


  const handleLogin = () => {
    login({ name: 'Mock User', email: 'user@example.com' });
    router.push('/verify');
  };

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-grid-slate-50/[0.05] p-4">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-headline text-primary">
            TASHARIF GS MOCK TEST EXAM PORTAL
          </CardTitle>
          <CardDescription>
            Sign in to access your exams and study materials.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col space-y-4">
            <Button onClick={handleLogin} className="w-full" size="lg">
              <FcGoogle className="mr-2 h-5 w-5" />
              Sign In with Google
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              By signing in, you agree to our terms of service.
            </p>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
