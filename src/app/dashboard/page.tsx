'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, BookOpen, ClipboardCheck, UserCheck, TestTube, CheckCircle, HelpCircle } from 'lucide-react';
import { examSchedule, compulsorySubjects } from '@/lib/mock-data';

export default function DashboardPage() {
  const { studentData, subjects, hasChosenOptionalSubjects } = useAuth();

  const upcomingExams = examSchedule
    .filter(exam => subjects.includes(exam.subject))
    .filter(exam => new Date(exam.date) > new Date())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const features = [
    {
      title: hasChosenOptionalSubjects ? 'Subjects Selected' : 'Select Subjects',
      description: hasChosenOptionalSubjects ? 'You have confirmed your optional subjects.' : 'Choose your optional subjects for the exams.',
      href: '/dashboard/subjects',
      icon: hasChosenOptionalSubjects ? CheckCircle : BookOpen,
      cta: hasChosenOptionalSubjects ? 'View Selection' : 'Choose Subjects',
      completed: hasChosenOptionalSubjects,
    },
    {
      title: 'View Exams',
      description: 'Access your exam schedule, question papers, and upload sheets.',
      href: '/dashboard/exams',
      icon: ClipboardCheck,
      cta: 'Go to Exams',
      completed: false,
    },
    {
      title: 'View Instructions',
      description: 'Read all exam rules and instructions carefully before you begin.',
      href: '/dashboard/instructions',
      icon: HelpCircle,
      cta: 'Read Instructions',
      completed: false,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-primary font-headline">
          Welcome back, {studentData?.name.split(' ')[0]}!
        </h1>
        <p className="text-muted-foreground">Explore & Attempt Your Mock Exams BY TASHARIF GS</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
         <Card className="bg-primary/5">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Subjects</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{subjects.length}</div>
                <p className="text-xs text-muted-foreground">
                    {compulsorySubjects.length} Compulsory + {subjects.length - compulsorySubjects.length} Optional
                </p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Upcoming Exams</CardTitle>
                <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{upcomingExams.length}</div>
                <p className="text-xs text-muted-foreground">
                    {upcomingExams.length > 0 ? `Next is ${upcomingExams[0].subject}` : "All exams completed"}
                </p>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Verification Status</CardTitle>
                <UserCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold text-green-600">Verified</div>
                <p className="text-xs text-muted-foreground">Roll No: {studentData?.rollNumber}</p>
            </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {features.map((feature) => (
          <Card key={feature.title} className="flex flex-col">
            <CardHeader>
                <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-md ${feature.completed ? 'bg-green-100' : 'bg-primary/10'}`}>
                        <feature.icon className={`h-6 w-6 ${feature.completed ? 'text-green-600' : 'text-primary'}`} />
                    </div>
                    <div>
                        <CardTitle>{feature.title}</CardTitle>
                        <CardDescription>{feature.description}</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="flex-grow flex items-end">
              <Button asChild className="w-full mt-auto" variant={feature.completed ? 'secondary' : 'default'}>
                <Link href={feature.href}>
                  {feature.completed ? <CheckCircle className="mr-2 h-4 w-4" /> : null}
                  {feature.cta} 
                  {feature.completed ? null : <ArrowRight className="ml-2 h-4 w-4" />}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
         {studentData && !studentData.hasCompletedTrial && (
            <Card className="flex flex-col border-dashed border-primary/50">
              <CardHeader>
                  <div className="flex items-center gap-4">
                      <div className="bg-primary/10 p-3 rounded-md">
                          <TestTube className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                          <CardTitle>Demo Trial Before Exam</CardTitle>
                          <CardDescription>Practice all features like scanning and uploading before your real exam. One-time only.</CardDescription>
                      </div>
                  </div>
              </CardHeader>
              <CardContent className="flex-grow flex items-end">
                <Button asChild className="w-full mt-auto">
                  <Link href="/dashboard/exams/mock-trial">
                    Start Trial <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
        )}
      </div>
    </div>
  );
}
