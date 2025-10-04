'use client';

import { useAuth } from '@/hooks/useAuth';
import { examSchedule } from '@/lib/mock-data';
import { ExamCard } from '@/components/exams/ExamCard';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { BookOpen } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function ExamsPage() {
  const { subjects } = useAuth();
  
  // Filter exams based on the subjects the student has selected
  const userExams = examSchedule.filter((exam) => subjects.includes(exam.subject))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-primary font-headline">
          YOUR MOCK EXAM'S ROOM
        </h1>
        <p className="text-muted-foreground">
          Enter Your Digital Exam Room For Your selected Subjects. Mark Attendance, Question Papers, Upload your Sheets at One Click.
        </p>
      </div>

      {userExams.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {userExams.map((exam) => (
            <ExamCard key={exam.id} exam={exam} />
          ))}
        </div>
      ) : (
        <Alert>
            <BookOpen className="h-4 w-4"/>
          <AlertTitle>No Subjects Selected</AlertTitle>
          <AlertDescription>
            You have not selected any optional subjects yet. Please go to the subjects page to make your selection.
            <Button asChild variant="link" className="p-1 h-auto">
                <Link href="/dashboard/subjects">Go to Subject Selection</Link>
            </Button>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
