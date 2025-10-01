import { NotificationScheduler } from '@/components/notifications/NotificationScheduler';

export default function NotificationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-primary font-headline">
          AI Notification Scheduler
        </h1>
        <p className="text-muted-foreground">
          Let our intelligent assistant schedule push notifications and alarms to remind you about your exams.
        </p>
      </div>
      <NotificationScheduler />
    </div>
  );
}
