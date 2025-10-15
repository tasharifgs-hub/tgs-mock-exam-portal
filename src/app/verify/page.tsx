'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal, UserCheck } from 'lucide-react';
import { db, auth } from '@/lib/firebase';
import { doc, getDoc, setDoc, runTransaction } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { compulsorySubjects } from '@/lib/mock-data';

const verificationSchema = z.object({
  tgsRegistrationId: z.string().min(1, 'TGS Registration ID is required'),
  examId: z.string().min(1, 'TGS Unique ID is required'),
  rollCode: z.string().min(1, 'Roll Code is required'),
  rollNumber: z.string().min(1, 'Roll Number is required'),
  name: z.string().min(1, 'Your full name is required'),
  mobileNo: z.string().min(10, 'A valid 10-digit mobile number is required'),
});

type VerificationFormValues = z.infer<typeof verificationSchema>;

export default function VerifyPage() {
  const { user, verifyStudent, isVerified, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<VerificationFormValues>({
    resolver: zodResolver(verificationSchema),
    defaultValues: {
      tgsRegistrationId: '',
      examId: '',
      rollCode: '',
      rollNumber: '',
      name: '',
      mobileNo: '',
    },
  });

    useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
        router.replace('/login');
        return;
    };
    if (isVerified) {
        router.replace('/dashboard');
        return;
    }
  }, [isLoading, isAuthenticated, isVerified, router]);


  useEffect(() => {
    if (user?.name) {
      form.setValue('name', user.name);
    }
  }, [user, form]);

  const onSubmit: SubmitHandler<VerificationFormValues> = async (data) => {
    setError(null);
    const currentUser = auth.currentUser;
    if (!currentUser) {
        setError('You must be logged in to verify.');
        return;
    }
    
    const studentDetails = {
        name: data.name,
        mobileNo: data.mobileNo,
        tgsRegistrationId: data.tgsRegistrationId,
        tgsUniqueId: data.examId, // mapping examId from form to tgsUniqueId
        rollCode: data.rollCode,
        rollNumber: data.rollNumber,
        uid: currentUser.uid,
        email: currentUser.email || '',
        subjects: compulsorySubjects,
        hasCompletedTrial: false,
        attendance: {},
    };

    try {
        await runTransaction(db, async (transaction) => {
            const preregRef = doc(db, 'preregistered_students', data.tgsRegistrationId);
            const preregSnap = await transaction.get(preregRef);

            if (!preregSnap.exists()) {
                throw new Error('Verification failed. No student found with that Registration ID.');
            }

            const dbData = preregSnap.data();

            if (dbData.isClaimed) {
                throw new Error('Verification failed. These registration details have already been linked to another account.');
            }
            
            if (
                dbData.examId !== data.examId ||
                dbData.rollCode !== data.rollCode ||
                dbData.rollNumber !== data.rollNumber
            ) {
                throw new Error('Verification failed. The details do not match our preregistered records.');
            }
            
            // If all checks pass, proceed with the transaction
            const studentDocRef = doc(db, 'students', currentUser.uid);
            
            transaction.set(studentDocRef, studentDetails);
            transaction.update(preregRef, { isClaimed: true });
        });

        // If transaction is successful, update the auth context and redirect
        await verifyStudent(studentDetails); 
        router.push('/dashboard');

    } catch (e: any) {
        if (e.code === 'permission-denied') {
            const studentDocRef = doc(db, 'students', currentUser.uid);
            const permissionError = new FirestorePermissionError({
                path: studentDocRef.path,
                operation: 'create',
                requestResourceData: studentDetails,
            });
            errorEmitter.emit('permission-error', permissionError);
        } else {
            console.error("Error during verification transaction:", e);
            setError(e.message || `An error occurred. Check the console for details.`);
        }
    }
  };
  
  if (isLoading || !isAuthenticated || isVerified) {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-background p-4">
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

  return (
    <main className="flex min-h-screen w-full items-center justify-center p-4">
      <Card className="w-full max-w-lg shadow-2xl">
        <CardHeader>
          <div className="flex items-center gap-4">
              <UserCheck className="h-8 w-8 text-primary"/>
              <div>
                <CardTitle className="text-2xl font-headline text-primary">One-Time Student Verification</CardTitle>
                <CardDescription>
                  Enter your details exactly as provided during registration to link your account.
                </CardDescription>
              </div>
          </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <Terminal className="h-4 w-4" />
                  <AlertTitle>Verification Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                        <Input placeholder="Your full name" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="mobileNo"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Mobile Number</FormLabel>
                        <FormControl>
                        <Input placeholder="Your 10-digit mobile no." {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
              </div>
               <FormField
                control={form.control}
                name="tgsRegistrationId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>TGS Registration ID</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter your TGS Registration ID" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="examId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>TGS Unique ID (examId)</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter your TGS Unique ID" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="rollCode"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Roll Code</FormLabel>
                        <FormControl>
                        <Input placeholder="Enter your Roll Code" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="rollNumber"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Roll Number</FormLabel>
                        <FormControl>
                        <Input placeholder="Enter your Roll Number" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
               </div>
              <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Verifying...' : 'Verify & Proceed'}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </main>
  );
}
