
'use client';

import { useAuth } from '@/hooks/useAuth';
import { compulsorySubjects, optionalMIL, optionalSIL } from '@/lib/mock-data';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Skeleton } from '../ui/skeleton';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Label } from '../ui/label';
import { useState, useEffect } from 'react';
import { CheckCircle } from 'lucide-react';

export function SubjectSelector() {
  const { subjects: initialSubjects, setSubjects: saveSubjectsToDB, isLoading } = useAuth();
  const { toast } = useToast();

  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    if (initialSubjects && initialSubjects.length > 0) {
      setSelectedSubjects(initialSubjects);
      // If optional subjects are already present, lock the form
      const hasOptional = initialSubjects.some(s => optionalMIL.includes(s) || optionalSIL.includes(s));
      if (hasOptional) {
        setIsLocked(true);
      }
    }
  }, [initialSubjects]);

  const handleOptionalChange = (subject: string, group: 'MIL' | 'SIL') => {
    // Start with compulsory subjects
    let newSubjects = [...compulsorySubjects];
    
    // Determine the selections for both optional groups
    const selectedMIL = group === 'MIL' ? subject : selectedSubjects.find(s => optionalMIL.includes(s));
    const selectedSIL = group === 'SIL' ? subject : selectedSubjects.find(s => optionalSIL.includes(s));

    if (selectedMIL) {
      newSubjects.push(selectedMIL);
    }
    if (selectedSIL) {
      newSubjects.push(selectedSIL);
    }

    setSelectedSubjects(newSubjects);
  };
  
  const handleSave = async () => {
    const selectedMIL = selectedSubjects.find(s => optionalMIL.includes(s));
    const selectedSIL = selectedSubjects.find(s => optionalSIL.includes(s));
    if (!selectedMIL || !selectedSIL) {
      toast({
        title: "Invalid Selection",
        description: "Please select one subject from each optional group.",
        variant: "destructive",
      });
      return;
    }
    setIsSaving(true);
    await saveSubjectsToDB(selectedSubjects);
    setIsSaving(false);
    setIsLocked(true); // Lock the form after saving
    toast({
      title: "Subjects Saved!",
      description: "Your subject selection has been confirmed and locked.",
    });
  };

  if (isLoading) {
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
          </CardContent>
        </Card>
      </div>
    );
  }

  const selectedMIL = selectedSubjects.find(s => optionalMIL.includes(s));
  const selectedSIL = selectedSubjects.find(s => optionalSIL.includes(s));

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Compulsory Subjects</CardTitle>
          <CardDescription>These subjects are mandatory for all students and are pre-selected.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {compulsorySubjects.map((subject) => (
            <div key={subject} className="flex items-center space-x-3 rounded-md border bg-muted p-4">
              <p className="font-medium text-muted-foreground">{subject}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Optional Subjects (MIL)</CardTitle>
          <CardDescription>Select one from this group. This choice will be final.</CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup 
            value={selectedMIL} 
            onValueChange={(val) => handleOptionalChange(val, 'MIL')} 
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            disabled={isLocked}
          >
            {optionalMIL.map((subject) => (
              <Label key={subject} htmlFor={subject} className={`flex items-center space-x-3 rounded-md border p-4 transition-all ${isLocked ? 'cursor-not-allowed opacity-70' : 'has-[:checked]:bg-primary/10 has-[:checked]:border-primary'}`}>
                <RadioGroupItem value={subject} id={subject} />
                <span className="font-medium">{subject}</span>
              </Label>
            ))}
          </RadioGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Optional Subjects (SIL)</CardTitle>
          <CardDescription>Select one from this group. This choice will be final.</CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup 
            value={selectedSIL} 
            onValueChange={(val) => handleOptionalChange(val, 'SIL')} 
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            disabled={isLocked}
          >
            {optionalSIL.map((subject) => (
              <Label key={subject} htmlFor={subject} className={`flex items-center space-x-3 rounded-md border p-4 transition-all ${isLocked ? 'cursor-not-allowed opacity-70' : 'has-[:checked]:bg-primary/10 has-[:checked]:border-primary'}`}>
                <RadioGroupItem value={subject} id={subject} />
                <span className="font-medium">{subject}</span>
              </Label>
            ))}
          </RadioGroup>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        {isLocked ? (
          <Button disabled>
            <CheckCircle className="mr-2 h-4 w-4" />
            Saved
          </Button>
        ) : (
           <Button onClick={handleSave} disabled={!selectedMIL || !selectedSIL || isSaving}>
            {isSaving ? 'Saving...' : 'Save Selection'}
          </Button>
        )}
      </div>
    </div>
  );
}
