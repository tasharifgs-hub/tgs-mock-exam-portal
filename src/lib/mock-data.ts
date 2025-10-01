import { Student, Exam } from './types';

// This mock data is no longer used for verification but is kept for reference
// and to avoid breaking other parts of the app that might still use it.
export const students: Student[] = [
  {
    name: 'Aarav Sharma',
    tgsRegistrationId: 'TGS2024001',
    tgsUniqueId: 'UNIQUE001',
    rollCode: 'RC01',
    rollNumber: 'RN001',
    mobileNo: '9876543210',
  },
  {
    name: 'Sanya Verma',
    tgsRegistrationId: 'TGS2024002',
    tgsUniqueId: 'UNIQUE002',
    rollCode: 'RC01',
    rollNumber: 'RN002',
    mobileNo: '9876543211',
  },
  {
    name: 'Rohan Mehra',
    tgsRegistrationId: 'TGS2024003',
    tgsUniqueId: 'UNIQUE003',
    rollCode: 'RC02',
    rollNumber: 'RN003',
    mobileNo: '9876543212',
  },
];

export const compulsorySubjects: string[] = ['Mathematics', 'Science', 'Social Studies (SST)'];
export const optionalSubjects: string[] = ['English', 'Hindi', 'Computer Science', 'Art'];


const getFutureDate = (days: number, hour: number, minute: number): Date => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(hour, minute, 0, 0);
    return date;
}

export const examSchedule: Exam[] = [
  {
    id: 'math-01',
    name: 'Mathematics Mid-Term',
    subject: 'Mathematics',
    date: getFutureDate(2, 9, 0).toISOString(),
    startTime: '09:00 AM',
    durationMinutes: 180,
    questionPaperUrl: '/path/to/math-paper.pdf',
  },
  {
    id: 'sci-01',
    name: 'Science Mid-Term',
    subject: 'Science',
    date: getFutureDate(3, 14, 0).toISOString(),
    startTime: '02:00 PM',
    durationMinutes: 150,
    questionPaperUrl: '/path/to/science-paper.pdf',
  },
  {
    id: 'sst-01',
    name: 'SST Mid-Term',
    subject: 'Social Studies (SST)',
    date: getFutureDate(4, 9, 0).toISOString(),
    startTime: '09:00 AM',
    durationMinutes: 180,
    questionPaperUrl: '/path/to/sst-paper.pdf',
  },
  {
    id: 'eng-01',
    name: 'English Literature Final',
    subject: 'English',
    date: getFutureDate(5, 14, 0).toISOString(),
    startTime: '02:00 PM',
    durationMinutes: 120,
    questionPaperUrl: '/path/to/english-paper.pdf',
  },
  {
    id: 'hin-01',
    name: 'Hindi Grammar Final',
    subject: 'Hindi',
    date: getFutureDate(6, 9, 0).toISOString(),
    startTime: '09:00 AM',
    durationMinutes: 120,
    questionPaperUrl: '/path/to/hindi-paper.pdf',
  },
  {
    id: 'cs-01',
    name: 'Computer Science Practical',
    subject: 'Computer Science',
    date: getFutureDate(7, 9, 0).toISOString(),
    startTime: '09:00 AM',
    durationMinutes: 90,
    questionPaperUrl: '/path/to/cs-paper.pdf',
  },
  {
    id: 'art-01',
    name: 'Art & Painting Final',
    subject: 'Art',
    date: getFutureDate(8, 13, 0).toISOString(),
    startTime: '01:00 PM',
    durationMinutes: 180,
    questionPaperUrl: '/path/to/art-paper.pdf',
  }
];
