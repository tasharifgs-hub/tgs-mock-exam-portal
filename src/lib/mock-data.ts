import { Exam } from './types';

// New subject structure
export const compulsorySubjects: string[] = ['SCIENCE : 112', 'MATHEMATICS : 110', 'SOCIAL SCIENCE : 111', 'TEST : 999'];
export const optionalMIL: string[] = ['HINDI (MIL) : 101', 'URDU (MIL) : 103', 'MAITHILI (MIL) : 104'];
export const optionalSIL: string[] = ['SANSKRIT (SIL) : 105', 'HINDI (SIL) : 106'];

const calculateDuration = (startTime: string, endTime: string): number => {
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);
    const startDate = new Date(0, 0, 0, startHour, startMinute, 0);
    const endDate = new Date(0, 0, 0, endHour, endMinute, 0);
    return (endDate.getTime() - startDate.getTime()) / 60000;
};

const formatTime = (time: string): string => {
    const [hour, minute] = time.split(':').map(Number);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const formattedHour = hour % 12 === 0 ? 12 : hour % 12;
    const formattedMinute = minute.toString().padStart(2, '0');
    return `${formattedHour}:${formattedMinute} ${ampm}`;
}

const createExam = (id: string, name: string, code: string, date: string, startTime: string, endTime: string): Exam => {
    const durationMinutes = calculateDuration(startTime, endTime);
    const isoDate = new Date(`${date}T${startTime}:00`);
    const subjectNameWithCode = `${name} : ${code}`;

    return {
        id,
        name: subjectNameWithCode.toUpperCase(),
        subject: subjectNameWithCode.toUpperCase(),
        code,
        date: isoDate.toISOString(),
        startTime: formatTime(startTime),
        endTime: formatTime(endTime),
        durationMinutes,
        questionPaperUrl: `/path/to/${id}.pdf`,
    };
};

export const examSchedule: Exam[] = [
    // TEST Exam for Full-Featured Testing
    {
        id: 'test-999',
        name: 'TEST : 999',
        subject: 'TEST : 999',
        code: '999',
        date: new Date(new Date().getTime() - 60 * 60 * 1000).toISOString(), // Starts 1 hour ago
        startTime: 'Always Open',
        endTime: 'Always Open',
        durationMinutes: 525600, // One year in minutes
        questionPaperUrl: `/path/to/test-999.pdf`,
    },
    // Mock Trial
    {
        id: 'mock-trial',
        name: 'MOCK TRIAL',
        subject: 'MOCK TRIAL : 001',
        code: '001',
        date: new Date().toISOString(), // Today
        startTime: 'Always Open',
        endTime: 'Always Open',
        durationMinutes: 0,
        questionPaperUrl: `/path/to/mock-trial.pdf`,
    },
    // MIL Subjects
    createExam('hindi-mil-101', 'HINDI (MIL)', '101', '2025-10-31', '14:00', '17:15'),
    createExam('urdu-mil-103', 'URDU (MIL)', '103', '2025-10-31', '14:00', '17:15'),
    createExam('maithili-mil-104', 'MAITHILI (MIL)', '104', '2025-10-31', '14:00', '17:15'),

    // Core Subjects
    createExam('science-112', 'SCIENCE', '112', '2025-11-01', '09:30', '12:15'),
    createExam('mathematics-110', 'MATHEMATICS', '110', '2025-11-02', '09:30', '12:45'),
    createExam('social-science-111', 'SOCIAL SCIENCE', '111', '2025-11-04', '09:30', '12:15'),
    
    // SIL Subjects
    createExam('sanskrit-sil-105', 'SANSKRIT (SIL)', '105', '2025-11-03', '09:30', '12:45'),
    createExam('hindi-sil-106', 'HINDI (SIL)', '106', '2025-11-03', '09:30', '12:45'),
];
