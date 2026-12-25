import { and, asc, eq, gt, isNull, or, sql } from 'drizzle-orm';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { db } from '../../db/index.js';
import {
  formQuestions,
  forms,
  formSubmissions,
  submissionAnswers,
  type StoredAnswerValue,
} from '../../db/schema.js';
import {
  type NotificationAnswerItem,
  sendSubmissionNotification,
} from '../email/email.service.js';

export const publicRouter = Router();

const MAX_NAME_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

interface FormAccessPayload {
  formId: string;
  hashId: string;
  verifiedFirstName: string;
}

const verifyNameSchema = z.object({
  firstName: z.string().trim().min(1, 'Please enter your first name').max(100),
});

const submitSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        value: z.string().max(5000).optional(),
        values: z.array(z.string().max(500)).optional(),
        note: z.string().trim().max(2000).optional(),
      })
    )
    .min(1, 'At least one answer is required'),
});

function isFormUnavailable(form: {
  isActive: boolean;
  expiresAt: Date | null;
}): boolean {
  if (!form.isActive) return true;
  if (form.expiresAt && form.expiresAt <= new Date()) return true;
  return false;
}

publicRouter.get('/forms/:hashId', async (req, res) => {
  const { hashId } = req.params;

  const [form] = await db
    .select({
      id: forms.id,
      welcomeHeading: forms.welcomeHeading,
      welcomeDescription: forms.welcomeDescription,
      theme: forms.theme,
      isActive: forms.isActive,
      expiresAt: forms.expiresAt,
      openedAt: forms.openedAt,
      consumedAt: forms.consumedAt,
    })
    .from(forms)
    .where(eq(forms.hashId, hashId))
    .limit(1);

  if (!form) {
    res.status(404).json({ status: 'invalid', message: 'This link is invalid.' });
    return;
  }

  if (form.consumedAt) {
    res.status(409).json({
      status: 'already_submitted',
      message: 'A response has already been submitted for this link.',
    });
    return;
  }

  if (isFormUnavailable(form)) {
    res.status(410).json({
      status: 'invalid',
      message: 'This form is no longer active or has expired.',
    });
    return;
  }

  res.json({
    status: 'valid',
    welcomeHeading: form.welcomeHeading,
    welcomeDescription: form.welcomeDescription,
    theme: form.theme,
  });
});

publicRouter.post('/forms/:hashId/verify-name', async (req, res) => {
  const parsed = verifyNameSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'First name is required.' });
    return;
  }

  const { hashId } = req.params;
  const { firstName } = parsed.data;

  const [form] = await db
    .select({
      id: forms.id,
      expectedFirstName: forms.expectedFirstName,
      isActive: forms.isActive,
      expiresAt: forms.expiresAt,
      openedAt: forms.openedAt,
      consumedAt: forms.consumedAt,
      failedNameAttempts: forms.failedNameAttempts,
      nameLockedUntil: forms.nameLockedUntil,
    })
    .from(forms)
    .where(eq(forms.hashId, hashId))
    .limit(1);

  if (!form || isFormUnavailable(form)) {
    res.status(404).json({ error: 'This link is invalid or has expired.' });
    return;
  }

  if (form.consumedAt) {
    res.status(409).json({ error: 'This form has already been submitted.' });
    return;
  }

  if (form.nameLockedUntil && form.nameLockedUntil > new Date()) {
    res.status(429).json({
      error: 'Too many verification attempts. Please try again in a few minutes.',
    });
    return;
  }

  const matches =
    firstName.trim().toLowerCase() === form.expectedFirstName.trim().toLowerCase();

  if (!matches) {
    const nextAttempts = form.failedNameAttempts + 1;
    const shouldLock = nextAttempts >= MAX_NAME_ATTEMPTS;

    await db
      .update(forms)
      .set({
        failedNameAttempts: shouldLock ? 0 : nextAttempts,
        nameLockedUntil: shouldLock ? new Date(Date.now() + LOCK_DURATION_MS) : null,
      })
      .where(eq(forms.id, form.id));

    res.status(403).json({
      error: "That doesn't match the name on this invitation. Please try again.",
    });
    return;
  }

  await db
    .update(forms)
    .set({
      failedNameAttempts: 0,
      nameLockedUntil: null,
      ...(!form.openedAt && { openedAt: new Date() }),
    })
    .where(eq(forms.id, form.id));

  const questions = await db.query.formQuestions.findMany({
    where: eq(formQuestions.formId, form.id),
    orderBy: [asc(formQuestions.orderIndex)],
    with: {
      options: {
        orderBy: (o, { asc: ascOpt }) => [ascOpt(o.orderIndex)],
      },
    },
  });

  const accessToken = jwt.sign(
    {
      formId: form.id,
      hashId,
      verifiedFirstName: firstName.trim(),
    } satisfies FormAccessPayload,
    env.FORM_TOKEN_SECRET,
    { expiresIn: '2h' }
  );

  res.json({
    accessToken,
    questions,
  });
});

publicRouter.post('/forms/:hashId/submit', async (req, res) => {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!bearerToken) {
    res.status(401).json({ error: 'Verification token is required.' });
    return;
  }

  let tokenPayload: FormAccessPayload;
  try {
    tokenPayload = jwt.verify(bearerToken, env.FORM_TOKEN_SECRET) as FormAccessPayload;
  } catch {
    res.status(401).json({ error: 'Verification session expired. Please verify your name again.' });
    return;
  }

  const { hashId } = req.params;
  if (tokenPayload.hashId !== hashId) {
    res.status(403).json({ error: 'Token does not match this form.' });
    return;
  }

  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid submission.' });
    return;
  }

  const result = await db.transaction(async (tx) => {
    const now = new Date();

    // Atomic single-use claim: succeeds only if active, unexpired, and unconsumed
    const [claimedForm] = await tx
      .update(forms)
      .set({ consumedAt: now, updatedAt: now })
      .where(
        and(
          eq(forms.id, tokenPayload.formId),
          eq(forms.hashId, hashId),
          eq(forms.isActive, true),
          isNull(forms.consumedAt),
          or(isNull(forms.expiresAt), gt(forms.expiresAt, sql`NOW()`))
        )
      )
      .returning({
        id: forms.id,
        internalTitle: forms.internalTitle,
        notificationEmail: forms.notificationEmail,
        submitConfirmationMessage: forms.submitConfirmationMessage,
      });

    if (!claimedForm) {
      return {
        ok: false as const,
        errorStatus: 409,
        errorMessage: 'This form is no longer accepting submissions.',
      };
    }

    const dbQuestions = await tx.query.formQuestions.findMany({
      where: eq(formQuestions.formId, claimedForm.id),
      with: { options: true },
    });

    const questionMap = new Map(dbQuestions.map((q) => [q.id, q]));

    const answerRows: Array<{
      questionId: string;
      questionSnapshot: string;
      answerValue: StoredAnswerValue;
    }> = [];

    for (const ans of parsed.data.answers) {
      const q = questionMap.get(ans.questionId);
      if (!q) {
        throw new Error(`Invalid questionId: ${ans.questionId}`);
      }

      const optionLabelMap = new Map(q.options.map((o) => [o.id, o.label]));
      const storedValue: StoredAnswerValue = {};

      if (q.questionType === 'single_select') {
        storedValue.value = ans.value ?? '';
        const label = ans.value ? optionLabelMap.get(ans.value) : undefined;
        if (label) storedValue.selectedLabels = [label];
      } else if (q.questionType === 'multi_select') {
        const vals = ans.values ?? [];
        storedValue.values = vals;
        storedValue.selectedLabels = vals
          .map((id) => optionLabelMap.get(id))
          .filter((l): l is string => Boolean(l));
      } else {
        storedValue.value = ans.value ?? '';
      }

      if (ans.note) {
        storedValue.note = ans.note;
      }

      answerRows.push({
        questionId: q.id,
        questionSnapshot: q.questionText,
        answerValue: storedValue,
      });
    }

    const [submission] = await tx
      .insert(formSubmissions)
      .values({
        formId: claimedForm.id,
        verifiedFirstName: tokenPayload.verifiedFirstName,
        submittedAt: now,
      })
      .returning();

    await tx.insert(submissionAnswers).values(
      answerRows.map((row) => ({
        submissionId: submission.id,
        questionId: row.questionId,
        questionSnapshot: row.questionSnapshot,
        answerValue: row.answerValue,
      }))
    );

    const notificationAnswers: NotificationAnswerItem[] = answerRows.map((row) => ({
      questionText: row.questionSnapshot,
      answerValue: row.answerValue,
    }));

    return {
      ok: true as const,
      submissionId: submission.id,
      submittedAt: now,
      form: claimedForm,
      notificationAnswers,
    };
  });

  if (!result.ok) {
    res.status(result.errorStatus).json({ error: result.errorMessage });
    return;
  }

  // Non-blocking email notification
  void sendSubmissionNotification({
    submissionId: result.submissionId,
    toEmail: result.form.notificationEmail,
    formTitle: result.form.internalTitle,
    verifiedFirstName: tokenPayload.verifiedFirstName,
    submittedAt: result.submittedAt,
    answers: result.notificationAnswers,
  }).catch((err) => {
    console.error('Background email notification failed:', err);
  });

  res.status(201).json({
    ok: true,
    confirmationMessage: result.form.submitConfirmationMessage,
  });
});
