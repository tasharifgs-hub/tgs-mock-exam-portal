'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Exam } from '@/lib/types';
import { storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useToast } from '../ui/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import Countdown from './Countdown';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../ui/alert-dialog';
import { CheckCircle, Clock, FileDown, Loader2, Paperclip, Upload, UserRoundCheck, XCircle } from 'lucide-react';
import { Progress } from '../ui/progress';

type ExamStatus = 'Pending' | 'AttendanceOpen' | 'ExamOngoing' | 'Finished';
type UploadSlot = 'omr' | 'answer' | 'attendanceA' | 'attendanceB';

interface UploadFile {
  file: File;
  progress: number;
  error?: string;
  url?: string;
}

interface UploadSlotState {
  file: File | null;
  isUploading: boolean;
  progress: number;
  uploadFinished: boolean;
  error?: string;
}

const FileUploadCard = ({
  title,
  description,
  slotKey,
  maxSizeMB,
  isDisabled,
  onFileSelect,
  onSubmit,
  uploadState,
}: {
  title: string;
  description: string;
  slotKey: UploadSlot;
  maxSizeMB: number;
  isDisabled: boolean;
  onFileSelect: (slot: UploadSlot, file: File | null) => void;
  onSubmit: (slot: UploadSlot) => void;
  uploadState: UploadSlotState;
}) => {

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > maxSizeMB * 1024 * 1024) {
        alert(`File size must be less than ${maxSizeMB}MB.`);
        e.target.value = ''; // Reset file input
        onFileSelect(slotKey, null);
    } else {
        onFileSelect(slotKey, file);
    }
  };

  return (
    <Card className={isDisabled && !uploadState.uploadFinished ? 'bg-muted/50' : ''}>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {uploadState.uploadFinished ? (
           <div className="flex items-center text-green-600 font-semibold"><CheckCircle className="mr-2 h-5 w-5"/> Uploaded Successfully</div>
        ) : (
          <>
            <div className="grid w-full max-w-sm items-center gap-1.5">
              <Label htmlFor={`${slotKey}-sheet`}>File (Max {maxSizeMB}MB)</Label>
              <Input 
                id={`${slotKey}-sheet`} 
                type="file" 
                accept="application/pdf,image/*" 
                onChange={handleFileChange}
                disabled={isDisabled || uploadState.isUploading}
              />
              {uploadState.file && <p className="text-xs flex items-center text-muted-foreground"><Paperclip className="h-3 w-3 mr-1"/>{uploadState.file.name}</p>}
            </div>
            {uploadState.isUploading && <Progress value={uploadState.progress} className="w-full" />}
            {uploadState.error && <p className="text-xs text-destructive">{uploadState.error}</p>}
          </>
        )}
      </CardContent>
      <CardFooter>
        <Button 
          onClick={() => onSubmit(slotKey)} 
          disabled={isDisabled || !uploadState.file || uploadState.isUploading || uploadState.uploadFinished} 
          className="w-full"
        >
          {uploadState.isUploading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Uploading...</> : <><Upload className="mr-2 h-4 w-4"/>Submit {title}</>}
        </Button>
      </CardFooter>
    </Card>
  );
};


export function ExamRoom({ exam }: { exam: Exam }) {
  const { studentData } = useAuth();
  const [status, setStatus] = useState<ExamStatus>('Pending');
  const [attendanceMarked, setAttendanceMarked] = useState(false);
  const [questionPaperUrl, setQuestionPaperUrl] = useState<string>('#');
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const [uploadSlots, setUploadSlots] = useState<Record<UploadSlot, UploadSlotState>>({
    omr: { file: null, isUploading: false, progress: 0, uploadFinished: false },
    answer: { file: null, isUploading: false, progress: 0, uploadFinished: false },
    attendanceA: { file: null, isUploading: false, progress: 0, uploadFinished: false },
    attendanceB: { file: null, isUploading: false, progress: 0, uploadFinished: false },
  });

  const examStartTime = useMemo(() => new Date(exam.date), [exam.date]);
  const examEndTime = useMemo(() => new Date(examStartTime.getTime() + exam.durationMinutes * 60000), [examStartTime, exam.durationMinutes]);
  
  const omrCloseTime = useMemo(() => new Date(examStartTime.getTime() + (exam.durationMinutes / 2) * 60000), [examStartTime, exam.durationMinutes]);
  const attendanceSheetsOpenTime = useMemo(() => new Date(examStartTime.getTime() + 30 * 60000), [examStartTime]);
  const attendanceSheetsCloseTime = useMemo(() => new Date(attendanceSheetsOpenTime.getTime() + 15 * 60000), [attendanceSheetsOpenTime]);

  useEffect(() => {
    const updateStatus = () => {
      const now = new Date();
      if (now < examStartTime) setStatus('Pending');
      else if (now >= examStartTime && now <= examEndTime) setStatus('ExamOngoing');
      else setStatus('Finished');
    };
    updateStatus();
    const interval = setInterval(updateStatus, 1000);
    return () => clearInterval(interval);
  }, [examStartTime, examEndTime]);

  useEffect(() => {
    const fetchQuestionPaperUrl = async () => {
      try {
        const paperRef = ref(storage, `question-papers/${exam.id}.pdf`);
        const url = await getDownloadURL(paperRef);
        setQuestionPaperUrl(url);
      } catch (error) {
        console.error("Error fetching question paper URL:", error);
        setQuestionPaperUrl('#');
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

  const handleDownloadPaper = async () => {
    if (status !== 'ExamOngoing' || questionPaperUrl === '#' || isDownloading) {
      toast({
        variant: "destructive",
        title: "Download Unavailable",
        description: "The question paper is not available for download at this time."
      });
      return;
    }

    setIsDownloading(true);
    try {
      const response = await fetch(questionPaperUrl);
      if (!response.ok) {
        throw new Error('Network response was not ok.');
      }
      const blob = await response.blob();
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `${exam.id}-question-paper.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(link.href);
      toast({
        title: "Download Started",
        description: "Your question paper is downloading."
      })
    } catch (error) {
      console.error("Download error:", error);
      toast({
        variant: "destructive",
        title: "Download Failed",
        description: "Could not download the question paper. Please check your connection and try again."
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleFileSelect = (slot: UploadSlot, file: File | null) => {
    setUploadSlots(prev => ({...prev, [slot]: {...prev[slot], file }}));
  }

  const handleUploadSheet = async (slot: UploadSlot) => {
    const currentState = uploadSlots[slot];
    if (!currentState.file || !studentData) {
        toast({ variant: "destructive", title: "Upload Error", description: "No file selected or user not identified." });
        return;
    }

    setUploadSlots(prev => ({...prev, [slot]: {...prev[slot], isUploading: true, progress: 0, error: undefined }}));
    
    const filePath = `submissions/${exam.id}/${studentData.tgsRegistrationId}/${slot}-${currentState.file.name}`;
    const fileRef = ref(storage, filePath);

    try {
        await uploadBytes(fileRef, currentState.file);
        setUploadSlots(prev => ({
            ...prev,
            [slot]: { ...prev[slot], isUploading: false, progress: 100, uploadFinished: true }
        }));
        toast({ title: "Upload Successful!", description: `${currentState.file.name} submitted.` });
    } catch(error) {
        console.error("File upload error:", error);
        const errorMessage = "There was an error submitting your file. Please try again.";
        setUploadSlots(prev => ({...prev, [slot]: {...prev[slot], isUploading: false, error: errorMessage }}));
        toast({ variant: "destructive", title: "Upload Failed", description: errorMessage });
    }
  };

  const isSlotDisabled = useCallback((slot: UploadSlot) => {
      const now = new Date();
      if (status !== 'ExamOngoing') return true;
      switch(slot) {
          case 'omr': return now > omrCloseTime;
          case 'answer': return false; // Always open during exam
          case 'attendanceA':
          case 'attendanceB':
              return !(now >= attendanceSheetsOpenTime && now <= attendanceSheetsCloseTime);
          default: return true;
      }
  }, [status, omrCloseTime, attendanceSheetsOpenTime, attendanceSheetsCloseTime]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-2xl font-headline text-primary">{exam.name}</CardTitle>
              <CardDescription>{exam.subject} - Code: {exam.code}</CardDescription>
            </div>
            <Badge variant={status === 'ExamOngoing' ? "destructive" : 'default'}>{status}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Countdown targetDate={exam.date} prefix="Exam starts in:" />
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Attendance & Paper */}
        <Card>
          <CardHeader><CardTitle>1. Pre-Exam Actions</CardTitle></CardHeader>
          <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-semibold"><UserRoundCheck /> Attendance</div>
                <p className="text-sm text-muted-foreground">You can mark your attendance anytime during the exam.</p>
                {attendanceMarked ? (
                    <div className="flex items-center text-green-600 font-semibold"><CheckCircle className="mr-2 h-5 w-5"/> Attendance Marked</div>
                ) : (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button disabled={status !== 'ExamOngoing'} className="w-full">
                            <Clock className="mr-2 h-4 w-4"/> Mark Attendance
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Confirm Your Details</AlertDialogTitle>
                          <AlertDialogDescription>
                            Confirm details before marking attendance. This is final.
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
                          <AlertDialogAction onClick={handleMarkAttendance}>Confirm Attendance</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                )}
              </div>
               <div className="space-y-2">
                <div className="flex items-center gap-2 font-semibold"><FileDown /> Question Paper</div>
                <p className="text-sm text-muted-foreground">Paper will unlock only when the exam begins.</p>
                 <Button 
                    onClick={handleDownloadPaper}
                    disabled={status !== 'ExamOngoing' || questionPaperUrl === '#' || isDownloading} 
                    className="w-full"
                  >
                    {isDownloading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                    ) : (
                      <FileDown className="mr-2 h-4 w-4"/>
                    )}
                    {isDownloading ? 'Downloading...' : 'Download Paper'}
                </Button>
              </div>
          </CardContent>
        </Card>

        { (status === 'Finished' || (status === 'ExamOngoing' && !attendanceMarked)) &&
          <Card className="bg-destructive/10 border-destructive md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><XCircle className="text-destructive"/> Important Alert</CardTitle>
              <CardDescription className="text-destructive">
                {status === 'Finished' && "This exam has finished. Submissions are no longer accepted."}
                {status === 'ExamOngoing' && !attendanceMarked && "You have not marked your attendance. Your submission may not be considered valid."}
              </CardDescription>
            </CardHeader>
          </Card>
       }
      </div>

       <Card>
        <CardHeader><CardTitle>2. Upload Sheets</CardTitle><CardDescription>Upload your documents in their respective time windows.</CardDescription></CardHeader>
        <CardContent className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <FileUploadCard 
                title="OMR Sheet"
                description={`Closes after 50% of exam time. (${(exam.durationMinutes / 2)} mins)`}
                slotKey="omr"
                maxSizeMB={2}
                isDisabled={isSlotDisabled('omr')}
                onFileSelect={handleFileSelect}
                onSubmit={handleUploadSheet}
                uploadState={uploadSlots.omr}
            />
            <FileUploadCard 
                title="Answer Sheet"
                description="Remains open for the full exam duration."
                slotKey="answer"
                maxSizeMB={15}
                isDisabled={isSlotDisabled('answer')}
                onFileSelect={handleFileSelect}
                onSubmit={handleUploadSheet}
                uploadState={uploadSlots.answer}
            />
            <FileUploadCard 
                title="Attendance Sheet 'A'"
                description="Opens for 15 mins, 30 mins after exam starts."
                slotKey="attendanceA"
                maxSizeMB={2}
                isDisabled={isSlotDisabled('attendanceA')}
                onFileSelect={handleFileSelect}
                onSubmit={handleUploadSheet}
                uploadState={uploadSlots.attendanceA}
            />
            <FileUploadCard 
                title="Attendance Sheet 'B'"
                description="Opens for 15 mins, 30 mins after exam starts."
                slotKey="attendanceB"
                maxSizeMB={2}
                isDisabled={isSlotDisabled('attendanceB')}
                onFileSelect={handleFileSelect}
                onSubmit={handleUploadSheet}
                uploadState={uploadSlots.attendanceB}
            />
        </CardContent>
       </Card>
    </div>
  );
}

    