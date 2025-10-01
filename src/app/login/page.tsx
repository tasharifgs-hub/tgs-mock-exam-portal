'use client';

import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FcGoogle } from 'react-icons/fc';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

export default function LoginPage() {
  const { login, isAuthenticated, isVerified } = useAuth();
  const router = useRouter();
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.push(isVerified ? '/dashboard' : '/verify');
    }
  }, [isAuthenticated, isVerified, router]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    await login();
    // No need to setIsLoggingIn(false) because the useEffect will trigger a redirect
  };

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-headline text-primary">
            TASHARIF GS MOCK TEST EXAM PORTAL
          </CardTitle>
          <CardDescription>
            Sign in with your Google account to continue.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col space-y-4">
            <Button onClick={handleLogin} className="w-full" size="lg" disabled={isLoggingIn}>
              {isLoggingIn ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              ) : (
                <FcGoogle className="mr-2 h-5 w-5" />
              )}
              {isLoggingIn ? 'Signing In...' : 'Sign In with Google'}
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
