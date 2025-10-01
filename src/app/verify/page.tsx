'use client';

import { useState } from 'react';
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
import { Terminal } from 'lucide-react';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Student } from '@/lib/types';

const verificationSchema = z.object({
  tgsRegistrationId: z.string().min(1, 'TGS Registration ID is required'),
  tgsUniqueId: z.string().min(1, 'TGS Unique ID is required'),
  rollCode: z.string().min(1, 'Roll Code is required'),
  rollNumber: z.string().min(1, 'Roll Number is required'),
});

type VerificationFormValues = z.infer<typeof verificationSchema>;

export default function VerifyPage() {
  const { verifyStudent } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<VerificationFormValues>({
    resolver: zodResolver(verificationSchema),
    defaultValues: {
      tgsRegistrationId: '',
      tgsUniqueId: '',
      rollCode: '',
      rollNumber: '',
    },
  });

  const onSubmit: SubmitHandler<VerificationFormValues> = async (data) => {
    setError(null);
    form.clearErrors();

    try {
      const docRef = doc(db, 'preregistered_students', data.tgsRegistrationId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const dbData = docSnap.data();
        
        // As per your screenshot: examId in DB is tgsUniqueId in form
        if (
          dbData.examId === data.tgsUniqueId &&
          dbData.rollCode === data.rollCode &&
          dbData.rollNumber === data.rollNumber
        ) {
          // We don't have student name in this collection, so we create a partial student object
          const student: Student = {
            name: 'Student', // We'll use a placeholder name
            tgsRegistrationId: data.tgsRegistrationId,
            tgsUniqueId: data.tgsUniqueId,
            rollCode: data.rollCode,
            rollNumber: data.rollNumber,
            mobileNo: '', // Not available in this collection
          };
          verifyStudent(student);
          router.push('/dashboard');
        } else {
          setError('Verification failed. The details do not match. Please check and try again.');
          form.reset();
        }
      } else {
        setError('Verification failed. No student found with that Registration ID.');
        form.reset();
      }
    } catch (e) {
      console.error("Error verifying student:", e);
      setError('An error occurred during verification. Please try again later.');
    }
  };

  return (
    <main className="flex min-h-screen w-full items-center justify-center p-4">
      <Card className="w-full max-w-lg shadow-2xl">
        <CardHeader>
          <CardTitle className="text-2xl font-headline text-primary">Student Verification</CardTitle>
          <CardDescription>
            Please enter your details to verify your identity before proceeding.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {error && (
                <Alert variant="destructive">
                  <Terminal className="h-4 w-4" />
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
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
                name="tgsUniqueId"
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
