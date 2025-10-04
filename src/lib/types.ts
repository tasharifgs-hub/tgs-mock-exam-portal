export interface User {
  name: string;
  email: string;
}

export interface Student {
  name: string;
  tgsRegistrationId: string;
  tgsUniqueId: string;
  rollCode: string;
  rollNumber: string;
  mobileNo: string;
}

export interface Exam {
  id: string;
  name: string;
  subject: string;
  code: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  questionPaperUrl: string;
}
