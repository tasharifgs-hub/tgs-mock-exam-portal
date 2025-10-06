'use client';

import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Exam } from '@/lib/types';
import { storage } from '@/lib/firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { useToast } from '../ui/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import Countdown from './Countdown';
import { Input } from '../ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../ui/alert-dialog';
import { CheckCircle, Clock, FileDown, Loader2, Paperclip, Upload, UserRoundCheck, XCircle, Camera, ScanLine, FileCheck2, Info } from 'lucide-react';
import { Progress } from '../ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import jsQR from 'jsqr';
import { Alert, AlertTitle, AlertDescription } from '../ui/alert';
import { format, toDate } from 'date-fns';

type ExamStatus = 'Pending' | 'AttendanceOpen' | 'ExamOngoing' | 'Finished' | 'Trial';
type UploadSlot = 'omr' | 'answer' | 'attendanceA' | 'attendanceB';
type UploadStep = 'confirm' | 'scan' | 'upload' | 'success';


interface UploadState {
  step: UploadStep;
  barcodeData: string | null;
  file: File | null;
  isScanning: boolean;
  isUploading: boolean;
  progress: number;
  error?: string;
}

const BarcodeScanner = ({ onScanSuccess }: { onScanSuccess: (data: string) => void }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let animationFrameId: number;

    const tick = () => {
      if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        if (canvasRef.current) {
          const canvas = canvasRef.current.getContext('2d');
          if (canvas) {
            canvasRef.current.height = videoRef.current.videoHeight;
            canvasRef.current.width = videoRef.current.videoWidth;
            canvas.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
            const imageData = canvas.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: "dontInvert",
            });
            if (code && code.data) {
              onScanSuccess(code.data);
              // Stop the stream after a successful scan
              if (stream) {
                stream.getTracks().forEach(track => track.stop());
              }
              cancelAnimationFrame(animationFrameId);
              return;
            }
          }
        }
      }
      animationFrameId = requestAnimationFrame(tick);
    };

    const startScan = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        setHasPermission(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setHasPermission(false);
        console.error("Camera access denied:", err);
      }
    };

    startScan();

    const currentStream = stream;
    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [onScanSuccess]);

  const handleCanPlay = () => {
    if (videoRef.current) {
      videoRef.current.play();
      requestAnimationFrame(tick);
    }
  };
  
  // New tick function for handleCanPlay - This is the source of the error. It's a duplicate.
  const tick = () => {
    if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
      if (canvasRef.current) {
        const canvas = canvasRef.current.getContext('2d');
        if (canvas) {
          canvasRef.current.height = videoRef.current.videoHeight;
          canvasRef.current.width = videoRef.current.videoWidth;
          canvas.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
          const imageData = canvas.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });
          if (code && code.data) {
            onScanSuccess(code.data);
            if (videoRef.current.srcObject) {
              const stream = videoRef.current.srcObject as MediaStream;
              stream.getTracks().forEach((track) => track.stop());
            }
            return; // Stop ticking
          }
        }
      }
    }
    requestAnimationFrame(tick);
  };

  return (
    <div className="relative w-full aspect-video rounded-md overflow-hidden border">
      {hasPermission === false && (
        <Alert variant="destructive">
          <AlertTitle>Camera Access Denied</AlertTitle>
          <AlertDescription>Please enable camera permissions in your browser to use the scanner.</AlertDescription>
        </Alert>
      )}
      <video ref={videoRef} className="w-full h-full object-cover" muted playsInline onCanPlay={handleCanPlay} />
      <canvas ref={canvasRef} style={{ display: 'none' }} />
       <div className="absolute inset-0 border-4 border-primary/50 pointer-events-none"/>
    </div>
  );
};


const UploadWorkflowCard = ({
  title,
  description,
  slotKey,
  maxSizeMB,
  isDisabled,
  isTrial,
  exam,
}: {
  title: string;
  description: string;
  slotKey: UploadSlot;
  maxSizeMB: number;
  isDisabled: boolean;
  isTrial: boolean;
  exam: Exam;
}) => {
  const { studentData } = useAuth();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>({
    step: 'confirm',
    barcodeData: null,
    file: null,
    isScanning: false,
    isUploading: false,
    progress: 0,
  });

  const resetWorkflow = useCallback(() => {
    setUploadState({
        step: 'confirm',
        barcodeData: null,
        file: null,
        isScanning: false,
        isUploading: false,
        progress: 0,
    });
    setIsOpen(false);
  }, []);

  const handleNextStep = () => {
    if (uploadState.step === 'confirm') setUploadState(prev => ({ ...prev, step: 'scan' }));
  }

  const handleStartScan = () => {
    setUploadState(prev => ({...prev, isScanning: true, error: undefined}));
  };

  const handleScan = (data: string) => {
    if (data) {
        setUploadState(prev => ({ ...prev, barcodeData: data, isScanning: false }));
        toast({ title: "Barcode Scanned!", description: `Data: ${data}`});
    } else {
        console.error('Scan Error: No data received');
        setUploadState(prev => ({ ...prev, isScanning: false, error: 'Could not scan barcode. Please try again with better lighting and focus.' }));
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > maxSizeMB * 1024 * 1024) {
        toast({ variant: 'destructive', title: `File too large`, description:`File size must be less than ${maxSizeMB}MB.`});
        e.target.value = '';
        setUploadState(prev => ({...prev, file: null}));
    } else {
        setUploadState(prev => ({...prev, file}));
    }
  };

 const handleUploadSheet = async () => {
    if (isTrial) {
        toast({ title: "Trial Mode", description: "File submission is disabled in trial mode." });
        setUploadState(prev => ({ ...prev, step: 'success' }));
        return;
    }

    if (!uploadState.file || !studentData || !uploadState.barcodeData) {
        toast({ variant: "destructive", title: "Upload Error", description: "Missing file, barcode data, or student details." });
        return;
    }

    setUploadState(prev => ({...prev, isUploading: true, progress: 0, error: undefined, step: 'upload' }));
    
    const filePath = `submissions/${exam.id}/${studentData.uid}/${slotKey}-${uploadState.barcodeData}-${uploadState.file.name}`;
    const fileRef = ref(storage, filePath);
    
    console.log(`Starting upload for: ${studentData.email} to path: ${filePath}`);

    const uploadTask = uploadBytesResumable(fileRef, uploadState.file);

    uploadTask.on('state_changed',
        (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            setUploadState(prev => ({...prev, progress: progress}));
            console.log('Upload is ' + progress + '% done');
        },
        (error) => {
            console.error("File upload error:", error);
            const errorMessage = "Upload failed. You may not have permission or there was a network error. Please try again.";
            setUploadState(prev => ({...prev, isUploading: false, error: errorMessage, step: 'scan' }));
            toast({ variant: "destructive", title: "Upload Failed", description: errorMessage });
        },
        () => {
            getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
                console.log('File available at', downloadURL);
                setUploadState(prev => ({ ...prev, isUploading: false, progress: 100, step: 'success' }));
                toast({ title: "Upload Successful!", description: `${uploadState.file?.name} submitted.` });
            });
        }
    );
  };
  
  const isFinalStep = uploadState.step === 'success';

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
        if (!open) {
          resetWorkflow();
        } else {
          setIsOpen(true);
        }
    }}>
      <Card className={(isDisabled && !isFinalStep) ? 'bg-muted/50' : ''}>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-lg">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
             { isFinalStep ? <CheckCircle className="h-5 w-5 text-green-600"/> : <div className={`h-2 w-2 rounded-full ${isDisabled ? 'bg-gray-400' : 'bg-green-500 animate-pulse'}`}/>}
          </div>
        </CardHeader>
        <CardContent>
            {isFinalStep && (
                <div className="flex flex-col items-center justify-center text-center space-y-2 h-full">
                    <FileCheck2 className="h-12 w-12 text-green-600" />
                    <p className="font-semibold">{isTrial ? "Trial Step Complete" : "Upload Complete"}</p>
                    <p className="text-xs text-muted-foreground">{uploadState.file?.name}</p>
                </div>
            )}
        </CardContent>
        <CardFooter>
          { !isFinalStep && (
            <DialogTrigger asChild>
              <Button disabled={isDisabled} className="w-full">
                <Upload className="mr-2 h-4 w-4" /> Upload Sheet
              </Button>
            </DialogTrigger>
          )}
           { isFinalStep && (
            <Button disabled className="w-full">
              <CheckCircle className="mr-2 h-4 w-4" /> {isTrial ? "Practiced" : "Uploaded"}
            </Button>
          )}
        </CardFooter>
      </Card>
      <DialogContent
        className="sm:max-w-[480px]"
        onInteractOutside={(e) => {
          if (uploadState.isUploading || uploadState.isScanning) {
            e.preventDefault();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>Upload: {title}</DialogTitle>
          <DialogDescription>
            Follow the steps to securely submit your sheet.
          </DialogDescription>
        </DialogHeader>

        {uploadState.step === 'confirm' && (
          <div className="space-y-4">
            <h3 className="font-semibold">Step 1: Confirm Your Details</h3>
             {studentData && (
              <div className="text-sm rounded-md border p-4 space-y-2 bg-muted/50">
                  <p><span className="font-semibold">Name:</span> {studentData.name}</p>
                  <p><span className="font-semibold">Mobile:</span> {studentData.mobileNo}</p>
                  <p><span className="font-semibold">TGS Reg ID:</span> {studentData.tgsRegistrationId}</p>
                  <p><span className="font-semibold">TGS Unique ID:</span> {studentData.tgsUniqueId}</p>
                  <p><span className="font-semibold">Roll Code:</span> {studentData.rollCode}</p>
                  <p><span className="font-semibold">Roll No:</span> {studentData.rollNumber}</p>
              </div>
            )}
            <p className="text-xs text-muted-foreground">Ensure these details match your physical sheet before proceeding.</p>
             <Button onClick={handleNextStep} className="w-full">Confirm &amp; Proceed to Scan</Button>
          </div>
        )}

        {uploadState.step === 'scan' && (
           <div className="space-y-4">
              <h3 className="font-semibold">Step 2: Scan Barcode &amp; Upload File</h3>
              {uploadState.error && (
                <Alert variant="destructive">
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{uploadState.error}</AlertDescription>
                </Alert>
              )}
              {/* Scanner Section */}
              <div className="p-4 border rounded-md space-y-4 text-center bg-muted/30">
                  <div className="flex items-center gap-2 font-medium"><ScanLine /> Barcode Scan</div>
                   {!uploadState.isScanning && !uploadState.barcodeData && (
                     <Button onClick={handleStartScan} variant="outline" className="w-full"><Camera className="mr-2 h-4 w-4"/>Start Scanner</Button>
                   )}
                    {uploadState.isScanning && (
                      <BarcodeScanner
                         onScanSuccess={handleScan}
                      />
                   )}
                    {uploadState.barcodeData && (
                        <div className="flex items-center justify-center text-green-600 font-semibold gap-2 p-2 bg-green-500/10 rounded-md">
                            <CheckCircle className="h-5 w-5"/> Barcode Scanned: {uploadState.barcodeData}
                        </div>
                    )}
              </div>
              
              {/* Upload Section */}
              <div className="p-4 border rounded-md space-y-4 bg-muted/30">
                 <div className="flex items-center gap-2 font-medium"><Paperclip /> File Upload</div>
                 <Input 
                    id={`${slotKey}-sheet`} 
                    type="file" 
                    accept="application/pdf,image/*" 
                    onChange={handleFileChange}
                    disabled={!uploadState.barcodeData}
                  />
                  {uploadState.file && <p className="text-xs text-muted-foreground">{uploadState.file.name}</p>}
              </div>

               <Button onClick={handleUploadSheet} disabled={!uploadState.file || !uploadState.barcodeData || uploadState.isUploading} className="w-full">
                  <Upload className="mr-2 h-4 w-4" />
                  {uploadState.isUploading ? `Uploading (${Math.round(uploadState.progress)}%)...` : 'Submit Sheet'}
               </Button>
           </div>
        )}

        {uploadState.step === 'upload' && (
            <div className="flex flex-col items-center justify-center text-center space-y-4 h-48">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="font-semibold">Uploading your file...</p>
                <Progress value={uploadState.progress} className="w-full" />
                <p className="text-sm text-muted-foreground">Please do not close this window.</p>
            </div>
        )}

        {uploadState.step === 'success' && (
            <div className="flex flex-col items-center justify-center text-center space-y-4 h-48">
                <CheckCircle className="h-12 w-12 text-green-600" />
                <p className="text-xl font-semibold">{isTrial ? "Practice Complete!" : "Upload Complete!"}</p>
                <p className="text-muted-foreground">{isTrial ? "You have successfully practiced the upload steps." : "Your file has been submitted successfully."}</p>
                <Button onClick={resetWorkflow} className="w-full">Close</Button>
            </div>
        )}
      </DialogContent>
    </Dialog>
  );
};


export function ExamRoom({ exam }: { exam: Exam }) {
  const { studentData, completeTrial, markStudentAttendance } = useAuth();
  const [status, setStatus] = useState<ExamStatus>('Pending');
  const [isDownloading, setIsDownloading] = useState(false);
  const { toast } = useToast();

  const isTrial = exam.id === 'mock-trial';
  const isTestExam = exam.id === 'test-999';

  const attendanceMarked = useMemo(() => {
    if (isTrial) return false; // Never show marked for trial
    return !!studentData?.attendance?.[exam.id];
  }, [studentData, exam.id, isTrial]);

  useEffect(() => {
    if (isTrial && studentData && !studentData.hasCompletedTrial) {
      completeTrial();
    }
  }, [isTrial, studentData, completeTrial]);

  const examStartTime = useMemo(() => toDate(exam.date), [exam.date]);
  const examEndTime = useMemo(() => new Date(examStartTime.getTime() + exam.durationMinutes * 60000), [examStartTime, exam.durationMinutes]);
  
  const getTimeSlots = useCallback((exam: Exam) => {
    const examDate = format(toDate(exam.date), 'yyyy-MM-dd');

    // Group 1: MIL Subjects
    if (exam.subject.includes('HINDI (MIL)') || exam.subject.includes('URDU (MIL)') || exam.subject.includes('MAITHILI (MIL)')) {
      return {
        omr: { start: toDate(`${examDate}T14:00:00`), end: toDate(`${examDate}T15:30:00`) },
        answer: { start: toDate(`${examDate}T14:00:00`), end: toDate(`${examDate}T17:15:00`) },
        attendanceA: { start: toDate(`${examDate}T14:15:00`), end: toDate(`${examDate}T14:30:00`) },
        attendanceB: { start: toDate(`${examDate}T14:20:00`), end: toDate(`${examDate}T14:35:00`) },
      };
    }
    
    // Group 3 & 4: Mathematics and SIL Subjects
    if (exam.subject.includes('MATHEMATICS') || exam.subject.includes('SANSKRIT (SIL)') || exam.subject.includes('HINDI (SIL)')) {
      return {
        omr: { start: toDate(`${examDate}T09:30:00`), end: toDate(`${examDate}T11:00:00`) },
        answer: { start: toDate(`${examDate}T09:30:00`), end: toDate(`${examDate}T12:45:00`) },
        attendanceA: { start: toDate(`${examDate}T10:15:00`), end: toDate(`${examDate}T10:30:00`) },
        attendanceB: { start: toDate(`${examDate}T10:40:00`), end: toDate(`${examDate}T10:50:00`) },
      };
    }

    // Group 2 & 5: Science and Social Science (Default)
    return {
      omr: { start: toDate(`${examDate}T09:30:00`), end: toDate(`${examDate}T10:45:00`) },
      answer: { start: toDate(`${examDate}T09:30:00`), end: toDate(`${examDate}T12:15:00`) },
      attendanceA: { start: toDate(`${examDate}T09:50:00`), end: toDate(`${examDate}T10:00:00`) },
      attendanceB: { start: toDate(`${examDate}T10:20:00`), end: toDate(`${examDate}T10:30:00`) },
    };
  }, []);

  const timeSlots = useMemo(() => getTimeSlots(exam), [exam, getTimeSlots]);
  
  useEffect(() => {
    if (isTrial || isTestExam) {
        setStatus('Trial'); // Using Trial status for always-open logic
        return;
    }
    const updateStatus = () => {
      const now = new Date();
      if (now < examStartTime) setStatus('Pending');
      else if (now >= examStartTime && now <= examEndTime) setStatus('ExamOngoing');
      else setStatus('Finished');
    };
    updateStatus();
    const interval = setInterval(updateStatus, 1000);
    return () => clearInterval(interval);
  }, [examStartTime, examEndTime, isTrial, isTestExam]);
  
  const handleMarkAttendance = async () => {
    if (isTrial) {
        toast({ title: 'Trial Mode', description: 'Attendance marking is for practice.'});
        return;
    }
    if (!studentData) {
        toast({ variant: 'destructive', title: 'Error', description: 'Student data not found.' });
        return;
    }
    try {
        console.log(`Marking attendance for student: ${studentData.uid}, exam: ${exam.id}`);
        await markStudentAttendance(exam.id);
        toast({
        title: 'Attendance Marked!',
        description: `Your attendance for ${exam.name} has been recorded.`,
        });
        console.log(`Attendance successfully marked for exam: ${exam.id}`);
    } catch (error) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Could not mark attendance. Please try again.',
        });
        console.error('Attendance marking error:', error);
    }
  };

  const handleDownloadPaper = async () => {
    if (status !== 'ExamOngoing' && !isTrial && !isTestExam) {
        toast({
            variant: "destructive",
            title: "Download Unavailable",
            description: "The question paper can only be downloaded during the exam time slot."
        });
        return;
    }

    if (isDownloading) return;

    setIsDownloading(true);
    toast({ title: "Preparing Download...", description: "Please wait while we fetch the paper." });

    try {
        const paperRef = ref(storage, `question-papers/${exam.id}.pdf`);
        console.log("Attempting to download paper from:", paperRef.fullPath);
        const url = await getDownloadURL(paperRef);
        
        // This opens the PDF in a new tab. Users can save from there.
        window.open(url, '_blank');

        toast({
            title: "Download Ready!",
            description: "Your question paper is opening in a new tab."
        });

    } catch (error: any) {
        console.error("Download error:", error);
        let description = "Could not download the question paper. Please try again later.";
        if (error.code === 'storage/object-not-found') {
            description = `The question paper for this exam (${exam.id}.pdf) has not been uploaded.`;
            console.error(`File not found: question-papers/${exam.id}.pdf`);
        } else if (error.code === 'storage/unauthorized') {
            description = "You do not have permission to download this file. Please check storage rules.";
            console.error("Firebase Storage: Unauthorized access.");
        }
        toast({
            variant: "destructive",
            title: "Download Failed",
            description: description
        });
    } finally {
        setIsDownloading(false);
    }
  };

  const isSlotDisabled = useCallback((slot: UploadSlot) => {
      if (isTrial || isTestExam) return false;

      const now = new Date();
      if (status !== 'ExamOngoing') return true;

      const slotTimes = timeSlots[slot];
      if (!slotTimes) return true; // Failsafe

      return !(now >= slotTimes.start && now <= slotTimes.end);
      
  }, [status, timeSlots, isTrial, isTestExam]);

  const formatTime = (date: Date) => `${format(date, 'p')} (IST)`;

  const getStatusBadgeVariant = () => {
    switch(status) {
        case 'ExamOngoing': return 'destructive';
        case 'Trial': return isTestExam ? 'default' : 'secondary';
        default: return 'default';
    }
  }

  const getStatusText = () => {
      if (isTestExam) return "Testing";
      if (isTrial) return "Trial";
      return status;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-2xl font-headline text-primary">{exam.name}</CardTitle>
              <CardDescription>{exam.subject} - Code: {exam.code}</CardDescription>
            </div>
            <Badge variant={getStatusBadgeVariant()}>{getStatusText()}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {!isTrial && !isTestExam && <Countdown targetDate={exam.date} prefix="Exam starts in:" />}
          {isTrial && <p className="text-sm font-medium text-muted-foreground">This is a trial mode. Practice all features freely.</p>}
          {isTestExam && <p className="text-sm font-medium text-muted-foreground">This is a full test mode. Submissions are real.</p>}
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
                         <Button
                            disabled={(status !== 'ExamOngoing' && !isTestExam && !isTrial) || attendanceMarked}
                            className="w-full"
                          >
                            <UserRoundCheck className="mr-2 h-4 w-4" /> Mark Attendance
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
                                <p><span className="font-semibold">Name:</span> {studentData.name}</p>
                                <p><span className="font-semibold">Mobile:</span> {studentData.mobileNo}</p>
                                <p><span className="font-semibold">TGS Reg ID:</span> {studentData.tgsRegistrationId}</p>
                                <p><span className="font-semibold">TGS Unique ID:</span> {studentData.tgsUniqueId}</p>
                                <p><span className="font-semibold">Roll Code:</span> {studentData.rollCode}</p>
                                <p><span className="font-semibold">Roll No:</span> {studentData.rollNumber}</p>
                            </div>
                        )}
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={handleMarkAttendance}>Confirm Attendance</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                )}
                 {(isTrial && !attendanceMarked) && (
                    <Button onClick={handleMarkAttendance} className="w-full">
                        <UserRoundCheck className="mr-2 h-4 w-4" /> Mark Attendance (Trial)
                    </Button>
                )}
              </div>
               <div className="space-y-2">
                <div className="flex items-center gap-2 font-semibold"><FileDown /> Question Paper</div>
                { (status !== 'ExamOngoing' && !isTrial && !isTestExam) &&
                    <p className="text-sm text-muted-foreground">Paper will unlock when the exam begins.</p>
                }
                 <Button 
                    onClick={handleDownloadPaper}
                    disabled={(status !== 'ExamOngoing' && !isTrial && !isTestExam) || isDownloading} 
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

        { (status === 'Finished' || (status === 'ExamOngoing' && !attendanceMarked && !isTrial && !isTestExam)) &&
          <Card className="bg-destructive/10 border-destructive md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><XCircle className="text-destructive"/> Important Alert</CardTitle>
              <CardDescription className="text-destructive">
                {status === 'Finished' && "This exam has finished. Submissions are no longer accepted."}
                {status === 'ExamOngoing' && !attendanceMarked && !isTrial && !isTestExam && "You must mark your attendance. Your submission may not be considered valid otherwise."}
              </CardDescription>
            </CardHeader>
          </Card>
       }
      </div>

       <Card>
        <CardHeader><CardTitle>2. Upload Sheets</CardTitle><CardDescription>Upload your documents in their respective time windows. Each submission requires a barcode scan.</CardDescription></CardHeader>
        <CardContent className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <UploadWorkflowCard
                title="OMR Sheet"
                description={isTrial || isTestExam ? 'Time: Always Open' : `Time: ${formatTime(timeSlots.omr.start)} - ${formatTime(timeSlots.omr.end)}`}
                slotKey="omr"
                maxSizeMB={2}
                isDisabled={isSlotDisabled('omr')}
                isTrial={isTrial}
                exam={exam}
            />
            <UploadWorkflowCard
                title="Answer Sheet"
                description={isTrial || isTestExam ? 'Time: Always Open' : `Time: ${formatTime(timeSlots.answer.start)} - ${formatTime(timeSlots.answer.end)}`}
                slotKey="answer"
                maxSizeMB={15}
                isDisabled={isSlotDisabled('answer')}
                isTrial={isTrial}
                exam={exam}
            />
            <UploadWorkflowCard
                title="Attendance Sheet 'A'"
                description={isTrial || isTestExam ? 'Time: Always Open' : `Time: ${formatTime(timeSlots.attendanceA.start)} - ${formatTime(timeSlots.attendanceA.end)}`}
                slotKey="attendanceA"
                maxSizeMB={2}
                isDisabled={isSlotDisabled('attendanceA')}
                isTrial={isTrial}
                exam={exam}
            />
            <UploadWorkflowCard
                title="Attendance Sheet 'B'"
                description={isTrial || isTestExam ? 'Time: Always Open' : `Time: ${formatTime(timeSlots.attendanceB.start)} - ${formatTime(timeSlots.attendanceB.end)}`}
                slotKey="attendanceB"
                maxSizeMB={2}
                isDisabled={isSlotDisabled('attendanceB')}
                isTrial={isTrial}
                exam={exam}
            />
        </CardContent>
       </Card>
    </div>
  );
}
