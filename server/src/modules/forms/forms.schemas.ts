import { z } from 'zod';

export const questionTypeSchema = z.enum([
  'single_select',
  'multi_select',
  'text',
  'date',
  'time',
  'datetime',
]);

export const navigationActionSchema = z.enum(['next', 'goto', 'submit', 'end_no_submit']);

export const formThemeSchema = z.enum(['minimal', 'romantic', 'funny', 'serious', 'sad']);

export const optionInputSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1, 'Option label is required').max(300),
  actionType: navigationActionSchema.default('next'),
  targetQuestionKey: z.string().nullable().optional(),
  customEndMessage: z.string().trim().max(1000).nullable().optional(),
});

export const questionInputSchema = z.object({
  clientKey: z.string().min(1),
  questionText: z.string().trim().min(1, 'Question text is required').max(500),
  description: z.string().trim().max(1000).nullable().optional(),
  questionType: questionTypeSchema,
  isRequired: z.boolean().default(true),
  allowBack: z.boolean().default(true),
  theme: formThemeSchema.nullable().optional(),
  defaultAction: navigationActionSchema.default('next'),
  defaultNextQuestionKey: z.string().nullable().optional(),
  defaultEndMessage: z.string().trim().max(1000).nullable().optional(),
  options: z.array(optionInputSchema).default([]),
});

export const upsertFormSchema = z.object({
  internalTitle: z.string().trim().min(1, 'Internal title is required').max(200),
  expectedFirstName: z.string().trim().min(1, 'Expected first name is required').max(100),
  welcomeHeading: z.string().trim().min(1, 'Welcome heading is required').max(200),
  welcomeDescription: z.string().trim().max(2000).nullable().optional(),
  submitConfirmationMessage: z
    .string()
    .trim()
    .min(1, 'Confirmation message is required')
    .max(2000),
  notificationEmail: z.string().trim().email('Valid notification email is required'),
  theme: formThemeSchema.default('romantic'),
  isActive: z.boolean().default(true),
  expiresAt: z.string().datetime({ offset: true }).nullable().optional(),
  questions: z.array(questionInputSchema).min(1, 'At least one question is required'),
});

export const patchFormSchema = upsertFormSchema.partial();

export type QuestionInput = z.infer<typeof questionInputSchema>;
export type UpsertFormInput = z.infer<typeof upsertFormSchema>;
