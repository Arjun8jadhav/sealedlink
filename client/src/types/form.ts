export type FormTheme = 'minimal' | 'romantic' | 'funny' | 'serious' | 'sad';

export type QuestionType =
  | 'single_select'
  | 'multi_select'
  | 'text'
  | 'date'
  | 'time'
  | 'datetime';

export type NavigationAction = 'next' | 'goto' | 'submit' | 'end_no_submit';

export type FormStatus = 'active' | 'submitted' | 'expired' | 'disabled';

export interface QuestionOption {
  id: string;
  questionId: string;
  orderIndex: number;
  label: string;
  actionType: NavigationAction;
  targetQuestionId: string | null;
  customEndMessage: string | null;
}

export interface FormQuestion {
  id: string;
  formId: string;
  orderIndex: number;
  questionText: string;
  description: string | null;
  questionType: QuestionType;
  isRequired: boolean;
  allowBack: boolean;
  theme: FormTheme | null;
  defaultAction: NavigationAction;
  defaultNextQuestionId: string | null;
  defaultEndMessage: string | null;
  options: QuestionOption[];
}

export interface StoredAnswerValue {
  value?: string;
  values?: string[];
  selectedLabels?: string[];
  note?: string;
}

export interface SubmissionAnswer {
  id: string;
  questionId: string;
  questionSnapshot: string;
  answerValue: StoredAnswerValue;
  createdAt: string;
}

export interface FormSubmissionSummary {
  id: string;
  verifiedFirstName: string;
  submittedAt: string;
  emailSentAt: string | null;
  emailError: string | null;
  answers?: SubmissionAnswer[];
}

export interface AdminFormSummary {
  id: string;
  hashId: string;
  internalTitle: string;
  expectedFirstName: string;
  notificationEmail?: string;
  theme?: FormTheme;
  isActive: boolean;
  expiresAt: string | null;
  openedAt: string | null;
  consumedAt: string | null;
  createdAt: string;
  status: FormStatus;
  submission: FormSubmissionSummary | null;
}

export interface AdminFormDetail extends AdminFormSummary {
  welcomeHeading: string;
  welcomeDescription: string | null;
  submitConfirmationMessage: string;
  notificationEmail: string;
  theme: FormTheme;
  questions: FormQuestion[];
}

export interface OverviewResponse {
  stats: {
    total: number;
    active: number;
    submitted: number;
    expiredOrDisabled: number;
  };
  recentForms: AdminFormSummary[];
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}
