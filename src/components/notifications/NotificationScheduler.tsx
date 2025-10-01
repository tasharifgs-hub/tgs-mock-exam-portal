'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Exam, examSchedule } from '@/lib/mock-data';
import { Button } from '@/components/ui/button';
import { scheduleNotificationsAction } from '@/app/actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BellRing, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { format } from 'date-fns';

export function NotificationScheduler() {
  const { studentData, subjects } = useAuth();
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});
  const [notificationSchedules, setNotificationSchedules] = useState<Record<string, string[]>>({});
  const { toast } = useToast();

  const userExams = examSchedule.filter((exam) => subjects.includes(exam.subject));

  const handleSchedule = async (exam: Exam) => {
    if (!studentData) return;

    setLoadingStates((prev) => ({ ...prev, [exam.id]: true }));

    const input = {
      examName: exam.name,
      subject: exam.subject,
      examDate: exam.date,
      startTime: exam.startTime,
      studentPreferences: 'Prefers reminders 1 day before, 1 hour before, and 15 minutes before exam start. Also one at the time of exam start.',
      tgsRegistrationId: studentData.tgsRegistrationId,
      tgsUniqueId: studentData.tgsUniqueId,
      rollCode: studentData.rollCode,
      rollNumber: studentData.rollNumber,
    };

    const timings = await scheduleNotificationsAction(input);
    
    setNotificationSchedules((prev) => ({ ...prev, [exam.id]: timings }));
    setLoadingStates((prev) => ({ ...prev, [exam.id]: false }));

    timings.forEach(timing => {
        const timeToNotification = new Date(timing).getTime() - new Date().getTime();
        if (timeToNotification > 0) {
            setTimeout(() => {
                toast({
                    title: `🔔 Exam Reminder: ${exam.name}`,
                    description: `Your exam for ${exam.subject} is starting soon.`,
                });
            }, timeToNotification);
        }
    });

    toast({
        title: "Notifications Scheduled!",
        description: `AI has scheduled reminders for ${exam.name}.`
    });
  };

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {userExams.map((exam) => (
        <Card key={exam.id}>
          <CardHeader>
            <CardTitle>{exam.name}</CardTitle>
            <CardDescription>{exam.subject}</CardDescription>
            <p className="text-sm text-muted-foreground">
              {format(new Date(exam.date), 'MMMM dd, yyyy')} at {exam.startTime}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={() => handleSchedule(exam)}
              disabled={loadingStates[exam.id]}
              className="w-full"
            >
              {loadingStates[exam.id] ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Scheduling...
                </>
              ) : (
                <>
                  <BellRing className="mr-2 h-4 w-4" />
                  Schedule AI Reminders
                </>
              )}
            </Button>
            {notificationSchedules[exam.id] && (
              <div className="space-y-2 rounded-md border p-4">
                <h4 className="font-semibold text-sm">Scheduled Timings:</h4>
                <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
                  {notificationSchedules[exam.id].map((time, index) => (
                    <li key={index}>{format(new Date(time), 'Pp')}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
