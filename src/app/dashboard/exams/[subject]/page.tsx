
import { examSchedule } from '@/lib/mock-data';
import { ExamRoom } from '@/components/exams/ExamRoom';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface ExamPageProps {
  params: {
    subject: string;
  };
}

export default async function ExamPage({ params: paramsPromise }: ExamPageProps) {
  const params = await paramsPromise;
  const exam = examSchedule.find((e) => e.id === params.subject);

  if (!exam) {
    notFound();
  }

  return (
    <div className="space-y-6">
       <div>
        <Button asChild variant="outline">
            <Link href="/dashboard/exams">
                <ArrowLeft className="mr-2 h-4 w-4"/>
                Back to All Exams
            </Link>
        </Button>
      </div>
      <ExamRoom exam={exam} />
    </div>
  );
}
