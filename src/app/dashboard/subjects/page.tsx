import { SubjectSelector } from '@/components/subjects/SubjectSelector';

export default function SubjectsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-primary font-headline">
          SELECT YOUR EXAM SUBJECTS
        </h1>
        <p className="text-muted-foreground">
          Please choose Carefully your subjects , You Can't Change it After saving selection
        </p>
      </div>
      <SubjectSelector />
    </div>
  );
}
