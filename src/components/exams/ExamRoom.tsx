'use client';

import { Exam } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import Countdown from './Countdown';
import { useEffect, useState } from 'react';
import { useToast } from '../ui/use-toast';
import { CheckCircle, Clock, FileDown, Loader2, Paperclip, Upload, UserRoundCheck, XCircle } from 'lucide-react';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { storage } from '@/lib/firebase';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useAuth } from '@/hooks/useAuth';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../ui/alert-dialog';

interface ExamRoomProps {
  exam: Exam;
}

type ExamStatus = 'Pending' | 'AttendanceOpen' | 'Ongoing' | 'Finished';

export function ExamRoom({ exam }: ExamRoomProps) {
  const { studentData } = useAuth();
  const [status, setStatus] = useState<ExamStatus>('Pending');
  const [attendanceMarked, setAttendanceMarked] = useState(false);
  const [omrSheet, setOmrSheet] = useState<File | null>(null);
  const [answerSheet, setAnswerSheet] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [questionPaperUrl, setQuestionPaperUrl] = useState<string>('#');
  const { toast } = useToast();

  const examStartTime = new Date(exam.date);
  const examEndTime = new Date(examStartTime.getTime() + exam.durationMinutes * 60000);
  const attendanceWindowStart = new Date(examStartTime.getTime() - 15 * 60000); // 15 mins before

  useEffect(() => {
    const updateStatus = () => {
      const now = new Date();
      if (now < attendanceWindowStart) setStatus('Pending');
      else if (now >= attendanceWindowStart && now < examStartTime) setStatus('AttendanceOpen');
      else if (now >= examStartTime && now <= examEndTime) setStatus('Ongoing');
      else setStatus('Finished');
    };
    updateStatus();
    const interval = setInterval(updateStatus, 1000);
    return () => clearInterval(interval);
  }, [attendanceWindowStart, examStartTime, examEndTime]);

  useEffect(() => {
    // Fetch question paper URL when the component mounts or exam changes
    const fetchQuestionPaperUrl = async () => {
      try {
        const paperRef = ref(storage, `question-papers/${exam.id}.pdf`);
        const url = await getDownloadURL(paperRef);
        setQuestionPaperUrl(url);
      } catch (error) {
        console.error("Error fetching question paper URL:", error);
        setQuestionPaperUrl('#'); // Reset if not found
      }
    };
    fetchQuestionPaperUrl();
  }, [exam.id]);


  const handleMarkAttendance = () => {
    setAttendanceMarked(true);
    toast({
      title: 'Attendance Marked!',
      description: `Your attendance for ${exam.name} has been recorded.`,
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'omr' | 'answer') => {
    if(e.target.files && e.target.files[0]){
        const file = e.target.files[0];
        if (type === 'omr') setOmrSheet(file);
        if (type === 'answer') setAnswerSheet(file);
        toast({
            title: "File Selected",
            description: `${file.name} is ready for upload.`
        })
    }
  }

  const handleUploadSheets = async () => {
    if (!omrSheet || !answerSheet) {
        toast({
            variant: "destructive",
            title: "Upload Error",
            description: "Please select both OMR and Answer sheets.",
        })
        return;
    }
    if (!studentData) {
        toast({ variant: "destructive", title: "Authentication Error", description: "Could not identify student." });
        return;
    }

    setIsUploading(true);

    try {
        // Define storage paths
        const omrPath = `submissions/${exam.id}/${studentData.tgsRegistrationId}/OMR-sheet-${omrSheet.name}`;
        const answerPath = `submissions/${exam.id}/${studentData.tgsRegistrationId}/Answer-sheet-${answerSheet.name}`;
        
        const omrRef = ref(storage, omrPath);
        const answerRef = ref(storage, answerPath);

        // Upload both files
        await uploadBytes(omrRef, omrSheet);
        await uploadBytes(answerRef, answerSheet);

        toast({
            title: "Upload Successful!",
            description: `Your sheets for ${exam.name} have been submitted.`
        });
        setOmrSheet(null);
        setAnswerSheet(null);

    } catch(error) {
        console.error("File upload error:", error);
        toast({
            variant: "destructive",
            title: "Upload Failed",
            description: "There was an error submitting your files. Please try again."
        })
    } finally {
        setIsUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-2xl font-headline text-primary">{exam.name}</CardTitle>
              <CardDescription>{exam.subject}</CardDescription>
            </div>
            <Badge variant={status === 'Ongoing' ? "destructive" : 'default'}>{status}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Countdown targetDate={exam.date} prefix="Exam starts in:" />
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Attendance */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
                <UserRoundCheck />
                <CardTitle className="text-lg">1. Attendance</CardTitle>
            </div>
            <CardDescription>Mark your attendance within 15 mins before the exam starts.</CardDescription>
          </CardHeader>
          <CardContent>
            {attendanceMarked ? (
                <div className="flex items-center text-green-600 font-semibold"><CheckCircle className="mr-2 h-5 w-5"/> Attendance Marked</div>
            ) : (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button disabled={status !== 'AttendanceOpen'} className="w-full">
                        <Clock className="mr-2 h-4 w-4"/> Mark Attendance
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Confirm Your Details</AlertDialogTitle>
                      <AlertDialogDescription>
                        Please confirm that these details are correct before marking your attendance. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    {studentData && (
                        <div className="text-sm rounded-md border p-4 space-y-2 bg-muted/50">
                            <div className="font-semibold">{studentData.name}</div>
                            <div className="text-muted-foreground">Reg ID: {studentData.tgsRegistrationId}</div>
                            <div className="text-muted-foreground">Roll No: {studentData.rollCode}-{studentData.rollNumber}</div>
                        </div>
                    )}
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleMarkAttendance}>Confirm & Mark Attendance</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
            )}
            {status === 'AttendanceOpen' && !attendanceMarked && <p className="text-xs text-muted-foreground mt-2">Attendance window is now open!</p>}
          </CardContent>
        </Card>

        {/* Question Paper */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
                <FileDown />
                <CardTitle className="text-lg">2. Question Paper</CardTitle>
            </div>
            <CardDescription>The paper will be available once the exam starts.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button disabled={(status !== 'Ongoing' && status !== 'Finished') || questionPaperUrl === '#'} className="w-full" asChild>
                <a href={questionPaperUrl} target="_blank" rel="noopener noreferrer">
                    <FileDown className="mr-2 h-4 w-4"/> Download Paper
                </a>
            </Button>
            {status === 'Pending' && <p className="text-xs text-muted-foreground mt-2">Paper is time-locked.</p>}
            {questionPaperUrl === '#' && (status === 'Ongoing' || status === 'Finished') && <p className="text-xs text-destructive mt-2">Paper not found.</p>}
          </CardContent>
        </Card>

        {/* Sheet Upload */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
                <Upload />
                <CardTitle className="text-lg">3. Upload Sheets</CardTitle>
            </div>
            <CardDescription>Upload OMR & Answer sheets before the time ends.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
             <div className="grid w-full max-w-sm items-center gap-1.5">
                <Label htmlFor="omr-sheet">OMR Sheet (PDF/Image)</Label>
                <Input id="omr-sheet" type="file" accept="application/pdf,image/*" onChange={(e) => handleFileUpload(e, 'omr')} disabled={status !== 'Ongoing' || isUploading} />
                {omrSheet && <p className="text-xs flex items-center text-muted-foreground"><Paperclip className="h-3 w-3 mr-1"/>{omrSheet.name}</p>}
             </div>
             <div className="grid w-full max-w-sm items-center gap-1.5">
                <Label htmlFor="answer-sheet">Answer Sheet (PDF/Image)</Label>
                <Input id="answer-sheet" type="file" accept="application/pdf,image/*" onChange={(e) => handleFileUpload(e, 'answer')} disabled={status !== 'Ongoing' || isUploading}/>
                {answerSheet && <p className="text-xs flex items-center text-muted-foreground"><Paperclip className="h-3 w-3 mr-1"/>{answerSheet.name}</p>}
             </div>
            <Button onClick={handleUploadSheets} disabled={status !== 'Ongoing' || isUploading} className="w-full">
              {isUploading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
              ) : (
                <Upload className="mr-2 h-4 w-4"/>
              )}
              {isUploading ? 'Submitting...' : 'Upload & Submit'}
            </Button>
          </CardContent>
        </Card>
      </div>

       { (status === 'Finished' || (status === 'Ongoing' && !attendanceMarked)) &&
          <Card className="bg-destructive/10 border-destructive">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><XCircle className="text-destructive"/> Important Alert</CardTitle>
              <CardDescription className="text-destructive">
                {status === 'Finished' && "This exam has finished. Submissions are no longer accepted."}
                {status === 'Ongoing' && !attendanceMarked && "You have not marked your attendance. Your submission may not be considered valid."}
              </CardDescription>
            </CardHeader>
          </Card>
       }
    </div>
  );
}
