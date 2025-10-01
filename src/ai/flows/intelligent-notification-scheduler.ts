'use server';

/**
 * @fileOverview This file defines a Genkit flow for intelligently scheduling notifications for students about upcoming exams and deadlines.
 *
 * The flow uses an LLM to determine the optimal timing for sending notifications based on the exam schedule and student preferences.
 * - `scheduleNotifications` - A function that schedules notifications for a given exam.
 * - `ScheduleNotificationsInput` - The input type for the scheduleNotifications function.
 * - `ScheduleNotificationsOutput` - The return type for the scheduleNotifications function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {defineFlow} from 'genkit/flow';

const ScheduleNotificationsInputSchema = z.object({
  examName: z.string().describe('The name of the exam.'),
  subject: z.string().describe('The subject of the exam.'),
  startTime: z.string().describe('The start time of the exam (e.g., 9:00 AM).'),
  examDate: z.string().describe('The date of the exam (e.g., 2024-07-20).'),
  studentPreferences: z
    .string()
    .optional()
    .describe(
      'Optional preferences of the student regarding notification timing (e.g., prefers notifications 1 hour before the exam).'
    ),
  tgsRegistrationId: z.string().describe('The TGS registration ID of the student.'),
  tgsUniqueId: z.string().describe('The TGS unique ID of the student.'),
  rollCode: z.string().describe('The roll code of the student.'),
  rollNumber: z.string().describe('The roll number of the student.'),
});

export type ScheduleNotificationsInput = z.infer<typeof ScheduleNotificationsInputSchema>;

const ScheduleNotificationsOutputSchema = z.object({
  notificationTimings: z
    .array(z.string().datetime())
    .describe(
      'A list of suggested notification timings in ISO 8601 format (e.g., ["2024-07-20T08:00:00Z", "2024-07-20T08:45:00Z"]). The timings should be calculated based on the exam start time and student preferences, providing helpful reminders.'
    ),
});

export type ScheduleNotificationsOutput = z.infer<typeof ScheduleNotificationsOutputSchema>;

export const scheduleNotifications = defineFlow(
  {
    name: 'scheduleNotifications',
    inputSchema: ScheduleNotificationsInputSchema,
    outputSchema: ScheduleNotificationsOutputSchema,
  },
  async (input) => {
    const prompt = `
      You are an intelligent notification scheduler for a student exam portal.
      Your task is to determine the optimal times to send notifications to a student about an upcoming exam.

      Exam Details:
      - Exam Name: ${input.examName}
      - Subject: ${input.subject}
      - Exam Date: ${input.examDate}
      - Start Time: ${input.startTime}

      Student Preferences: ${input.studentPreferences || 'Default (3 reminders: 1 day before, 1 hour before, and 15 minutes before the exam)'}

      Current Date/Time for reference: ${new Date().toISOString()}

      Based on these details, please provide a list of notification timings.
      The timings should be logical and helpful. For example, a notification a day before, an hour before, and just before the exam starts.
      Return the timings as an array of strings in ISO 8601 format.
    `;

    const llmResponse = await ai.generate({
      prompt,
      model: 'googleai/gemini-1.5-flash',
      output: {
        schema: ScheduleNotificationsOutputSchema,
      },
    });

    return llmResponse.output() || { notificationTimings: [] };
  }
);
