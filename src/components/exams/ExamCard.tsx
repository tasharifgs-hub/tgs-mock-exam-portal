'use client';

import Link from 'next/link';
import { Exam } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Calendar, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { useEffect, useState } from 'react';

interface ExamCardProps {
  exam: Exam;
}

export function ExamCard({ exam }: ExamCardProps) {
  const [status, setStatus] = useState<'Upcoming' | 'Ongoing' | 'Finished'>('Upcoming');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);


  useEffect(() => {
    if (!isClient) return;

    const checkStatus = () => {
      const now = new Date();
      const startTime = new Date(exam.date);
      const endTime = new Date(startTime.getTime() + exam.durationMinutes * 60000);

      if (now > endTime) {
        setStatus('Finished');
      } else if (now >= startTime && now <= endTime) {
        setStatus('Ongoing');
      } else {
        setStatus('Upcoming');
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [exam.date, exam.durationMinutes, isClient]);

  const getBadgeVariant = () => {
    switch (status) {
      case 'Ongoing':
        return 'destructive';
      case 'Finished':
        return 'secondary';
      default:
        return 'default';
    }
  };

  const [subjectName, subjectCode] = exam.subject.split(' : ');

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    let durationString = '';
    if (hours > 0) {
      durationString += `${hours} Hour${hours > 1 ? 's' : ''} `;
    }
    if (remainingMinutes > 0) {
      durationString += `${remainingMinutes} Minute${remainingMinutes > 1 ? 's' : ''}`;
    }
    return durationString.trim();
  };

  return (
    <Card className="flex flex-col transition-all hover:shadow-md hover:-translate-y-1">
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="text-lg">{subjectName}</CardTitle>
                {subjectCode && <CardDescription>Subject Code: {subjectCode}</CardDescription>}
            </div>
            {isClient && <Badge variant={getBadgeVariant()}>{status}</Badge>}
        </div>
      </CardHeader>
      <CardContent className="flex-grow space-y-2 text-sm text-muted-foreground">
        <div className="flex items-center">
            <Calendar className="mr-2 h-4 w-4" />
            <span>{format(new Date(exam.date), 'EEEE, MMMM dd, yyyy')}</span>
        </div>
        <div className="flex items-center">
            <Clock className="mr-2 h-4 w-4" />
            <span>
                {exam.startTime} - {exam.endTime} [{formatDuration(exam.durationMinutes)}]
            </span>
        </div>
      </CardContent>
      <CardFooter>
        <Button asChild className="w-full mt-auto">
          <Link href={`/dashboard/exams/${exam.id}`}>
            Enter Exam Room <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
