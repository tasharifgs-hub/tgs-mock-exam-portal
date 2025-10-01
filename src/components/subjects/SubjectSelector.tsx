'use client';

import { useAuth } from '@/hooks/useAuth';
import { compulsorySubjects, optionalSubjects } from '@/lib/mock-data';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Skeleton } from '../ui/skeleton';

export function SubjectSelector() {
  const { subjects, setSubjects, isLoading } = useAuth();
  const { toast } = useToast();

  const handleSubjectChange = (subject: string, checked: boolean) => {
    if (!subjects) return;
    const currentOptional = subjects.filter(s => !compulsorySubjects.includes(s));

    if (checked) {
      if (currentOptional.length < 2) {
        setSubjects([...subjects, subject]);
      } else {
        toast({
          title: "Selection Limit Reached",
          description: "You can only select 2 optional subjects.",
          variant: "destructive",
        });
      }
    } else {
      setSubjects(subjects.filter((s) => s !== subject));
    }
  };
  
  if (isLoading || !subjects) {
    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-4 w-3/4" />
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-4 w-3/4" />
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                </CardContent>
            </Card>
        </div>
    );
  }

  const selectedOptionalCount = subjects.filter(s => !compulsorySubjects.includes(s)).length;

  const handleSave = () => {
    if (selectedOptionalCount !== 2) {
      toast({
        title: "Invalid Selection",
        description: "Please select exactly 2 optional subjects.",
        variant: "destructive",
      });
      return;
    }
    // The setSubjects in AuthContext already saves to Firestore, so we just give feedback.
    toast({
      title: "Subjects Saved!",
      description: "Your subject selection has been updated.",
    });
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Compulsory Subjects</CardTitle>
          <CardDescription>These subjects are mandatory for all students.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {compulsorySubjects.map((subject) => (
            <div key={subject} className="flex items-center space-x-3 rounded-md border p-4">
              <Checkbox id={`compulsory-${subject}`} checked disabled />
              <label
                htmlFor={`compulsory-${subject}`}
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                {subject}
              </label>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Optional Subjects</CardTitle>
          <CardDescription>Please select exactly 2 subjects from the list below. ({selectedOptionalCount}/2 selected)</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {optionalSubjects.map((subject) => (
            <div key={subject} className="flex items-center space-x-3 rounded-md border p-4">
              <Checkbox
                id={subject}
                checked={subjects.includes(subject)}
                onCheckedChange={(checked) => handleSubjectChange(subject, checked as boolean)}
                disabled={selectedOptionalCount >= 2 && !subjects.includes(subject)}
              />
              <label
                htmlFor={subject}
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                {subject}
              </label>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={selectedOptionalCount !== 2}>
          Save Selection
        </Button>
      </div>
    </div>
  );
}
