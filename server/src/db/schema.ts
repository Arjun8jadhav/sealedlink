import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';

export const questionTypeEnum = pgEnum('question_type', [
  'single_select',
  'multi_select',
  'text',
  'date',
  'time',
  'datetime',
]);

export const navigationActionEnum = pgEnum('navigation_action', [
  'next',
  'goto',
  'submit',
  'end_no_submit',
]);

export const formThemeEnum = pgEnum('form_theme', [
  'minimal',
  'romantic',
  'funny',
  'serious',
  'sad',
]);

export const admins = pgTable('admins', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const forms = pgTable(
  'forms',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => admins.id, { onDelete: 'cascade' }),
    hashId: text('hash_id').notNull(),
    internalTitle: text('internal_title').notNull(),
    expectedFirstName: text('expected_first_name').notNull(),
    welcomeHeading: text('welcome_heading').notNull(),
    welcomeDescription: text('welcome_description'),
    submitConfirmationMessage: text('submit_confirmation_message').notNull(),
    notificationEmail: text('notification_email').notNull(),
    theme: formThemeEnum('theme').default('romantic').notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    openedAt: timestamp('opened_at', { withTimezone: true }),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    failedNameAttempts: integer('failed_name_attempts').default(0).notNull(),
    nameLockedUntil: timestamp('name_locked_until', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('forms_hash_id_uq').on(table.hashId),
    index('forms_admin_id_idx').on(table.adminId),
  ]
);

export const formQuestions = pgTable(
  'form_questions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    formId: uuid('form_id')
      .notNull()
      .references(() => forms.id, { onDelete: 'cascade' }),
    orderIndex: integer('order_index').notNull(),
    questionText: text('question_text').notNull(),
    description: text('description'),
    questionType: questionTypeEnum('question_type').notNull(),
    isRequired: boolean('is_required').default(true).notNull(),
    allowBack: boolean('allow_back').default(true).notNull(),
    theme: formThemeEnum('theme'),
    defaultAction: navigationActionEnum('default_action').default('next').notNull(),
    defaultNextQuestionId: uuid('default_next_question_id').references(
      (): AnyPgColumn => formQuestions.id,
      { onDelete: 'set null' }
    ),
    defaultEndMessage: text('default_end_message'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('form_questions_form_order_idx').on(table.formId, table.orderIndex)]
);

export const questionOptions = pgTable(
  'question_options',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    questionId: uuid('question_id')
      .notNull()
      .references(() => formQuestions.id, { onDelete: 'cascade' }),
    orderIndex: integer('order_index').notNull(),
    label: text('label').notNull(),
    actionType: navigationActionEnum('action_type').default('next').notNull(),
    targetQuestionId: uuid('target_question_id').references(
      (): AnyPgColumn => formQuestions.id,
      { onDelete: 'set null' }
    ),
    customEndMessage: text('custom_end_message'),
  },
  (table) => [index('question_options_question_order_idx').on(table.questionId, table.orderIndex)]
);

export interface StoredAnswerValue {
  value?: string;
  values?: string[];
  selectedLabels?: string[];
  note?: string;
}

export const formSubmissions = pgTable(
  'form_submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    formId: uuid('form_id')
      .notNull()
      .references(() => forms.id, { onDelete: 'cascade' }),
    verifiedFirstName: text('verified_first_name').notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).defaultNow().notNull(),
    emailSentAt: timestamp('email_sent_at', { withTimezone: true }),
    emailError: text('email_error'),
  },
  (table) => [uniqueIndex('form_submissions_form_id_uq').on(table.formId)]
);

export const submissionAnswers = pgTable(
  'submission_answers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    submissionId: uuid('submission_id')
      .notNull()
      .references(() => formSubmissions.id, { onDelete: 'cascade' }),
    questionId: uuid('question_id')
      .notNull()
      .references(() => formQuestions.id, { onDelete: 'cascade' }),
    questionSnapshot: text('question_snapshot').notNull(),
    answerValue: jsonb('answer_value').$type<StoredAnswerValue>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('submission_answers_submission_idx').on(table.submissionId)]
);

// Relations
export const adminsRelations = relations(admins, ({ many }) => ({
  forms: many(forms),
}));

export const formsRelations = relations(forms, ({ one, many }) => ({
  admin: one(admins, {
    fields: [forms.adminId],
    references: [admins.id],
  }),
  questions: many(formQuestions),
  submission: one(formSubmissions),
}));

export const formQuestionsRelations = relations(formQuestions, ({ one, many }) => ({
  form: one(forms, {
    fields: [formQuestions.formId],
    references: [forms.id],
  }),
  options: many(questionOptions, { relationName: 'questionOptions' }),
}));

export const questionOptionsRelations = relations(questionOptions, ({ one }) => ({
  question: one(formQuestions, {
    fields: [questionOptions.questionId],
    references: [formQuestions.id],
    relationName: 'questionOptions',
  }),
}));

export const formSubmissionsRelations = relations(formSubmissions, ({ one, many }) => ({
  form: one(forms, {
    fields: [formSubmissions.formId],
    references: [forms.id],
  }),
  answers: many(submissionAnswers),
}));

export const submissionAnswersRelations = relations(submissionAnswers, ({ one }) => ({
  submission: one(formSubmissions, {
    fields: [submissionAnswers.submissionId],
    references: [formSubmissions.id],
  }),
  question: one(formQuestions, {
    fields: [submissionAnswers.questionId],
    references: [formQuestions.id],
  }),
}));
