import { SubjectSelector } from '@/components/subjects/SubjectSelector';

export default function SubjectsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-primary font-headline">
          Subject Selection
        </h1>
        <p className="text-muted-foreground">
          Confirm your compulsory subjects and choose your optional ones for the upcoming exams.
        </p>
      </div>
      <SubjectSelector />
    </div>
  );
}
