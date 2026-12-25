import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../../db/index.js';
import {
  formQuestions,
  forms,
  questionOptions,
} from '../../db/schema.js';
import { requireAuth } from '../auth/auth.middleware.js';
import {
  patchFormSchema,
  type QuestionInput,
  upsertFormSchema,
} from './forms.schemas.js';

export const formsRouter = Router();
formsRouter.use(requireAuth);

export type FormStatus = 'active' | 'submitted' | 'expired' | 'disabled';

export function computeFormStatus(form: {
  isActive: boolean;
  consumedAt: Date | null;
  expiresAt: Date | null;
}): FormStatus {
  if (form.consumedAt) return 'submitted';
  if (form.expiresAt && form.expiresAt <= new Date()) return 'expired';
  if (!form.isActive) return 'disabled';
  return 'active';
}

function generateHashId(): string {
  return crypto.randomBytes(6).toString('base64url');
}

async function insertQuestionsAndOptions(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  formId: string,
  questionsInput: QuestionInput[]
): Promise<void> {
  const keyToId = new Map<string, string>();
  const insertedQuestions: Array<{ id: string; input: QuestionInput }> = [];

  for (let i = 0; i < questionsInput.length; i++) {
    const q = questionsInput[i];
    const [inserted] = await tx
      .insert(formQuestions)
      .values({
        formId,
        orderIndex: i,
        questionText: q.questionText,
        description: q.description ?? null,
        questionType: q.questionType,
        isRequired: q.isRequired,
        allowBack: q.allowBack,
        theme: q.theme ?? null,
        defaultAction: q.defaultAction,
        defaultEndMessage: q.defaultEndMessage ?? null,
      })
      .returning({ id: formQuestions.id });

    keyToId.set(q.clientKey, inserted.id);
    insertedQuestions.push({ id: inserted.id, input: q });
  }

  for (const { id: questionId, input } of insertedQuestions) {
    if (input.defaultAction === 'goto' && input.defaultNextQuestionKey) {
      const resolvedNextId = keyToId.get(input.defaultNextQuestionKey) ?? null;
      if (resolvedNextId) {
        await tx
          .update(formQuestions)
          .set({ defaultNextQuestionId: resolvedNextId })
          .where(eq(formQuestions.id, questionId));
      }
    }

    if (input.options.length > 0) {
      await tx.insert(questionOptions).values(
        input.options.map((opt, idx) => ({
          questionId,
          orderIndex: idx,
          label: opt.label,
          actionType: opt.actionType,
          targetQuestionId:
            opt.actionType === 'goto' && opt.targetQuestionKey
              ? (keyToId.get(opt.targetQuestionKey) ?? null)
              : null,
          customEndMessage: opt.customEndMessage ?? null,
        }))
      );
    }
  }
}

formsRouter.get('/overview', async (req, res) => {
  const adminId = req.admin!.id;

  const allForms = await db.query.forms.findMany({
    where: eq(forms.adminId, adminId),
    orderBy: [desc(forms.createdAt)],
    with: {
      submission: {
        columns: {
          id: true,
          verifiedFirstName: true,
          submittedAt: true,
          emailSentAt: true,
          emailError: true,
        },
      },
    },
  });

  let activeCount = 0;
  let submittedCount = 0;
  let expiredOrDisabledCount = 0;

  const mapped = allForms.map((f) => {
    const status = computeFormStatus(f);
    if (status === 'active') activeCount++;
    else if (status === 'submitted') submittedCount++;
    else expiredOrDisabledCount++;

    return {
      id: f.id,
      hashId: f.hashId,
      internalTitle: f.internalTitle,
      expectedFirstName: f.expectedFirstName,
      isActive: f.isActive,
      expiresAt: f.expiresAt,
      openedAt: f.openedAt,
      consumedAt: f.consumedAt,
      createdAt: f.createdAt,
      status,
      submission: f.submission ?? null,
    };
  });

  res.json({
    stats: {
      total: allForms.length,
      active: activeCount,
      submitted: submittedCount,
      expiredOrDisabled: expiredOrDisabledCount,
    },
    recentForms: mapped.slice(0, 10),
  });
});

formsRouter.get('/forms', async (req, res) => {
  const adminId = req.admin!.id;

  const allForms = await db.query.forms.findMany({
    where: eq(forms.adminId, adminId),
    orderBy: [desc(forms.createdAt)],
    with: {
      submission: {
        columns: {
          id: true,
          verifiedFirstName: true,
          submittedAt: true,
          emailSentAt: true,
          emailError: true,
        },
      },
    },
  });

  res.json({
    forms: allForms.map((f) => ({
      id: f.id,
      hashId: f.hashId,
      internalTitle: f.internalTitle,
      expectedFirstName: f.expectedFirstName,
      notificationEmail: f.notificationEmail,
      isActive: f.isActive,
      expiresAt: f.expiresAt,
      openedAt: f.openedAt,
      consumedAt: f.consumedAt,
      createdAt: f.createdAt,
      status: computeFormStatus(f),
      submission: f.submission ?? null,
    })),
  });
});

formsRouter.post('/forms', async (req, res) => {
  const parsed = upsertFormSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid form payload' });
    return;
  }

  const data = parsed.data;
  const adminId = req.admin!.id;
  const hashId = generateHashId();

  const created = await db.transaction(async (tx) => {
    const [form] = await tx
      .insert(forms)
      .values({
        adminId,
        hashId,
        internalTitle: data.internalTitle,
        expectedFirstName: data.expectedFirstName,
        welcomeHeading: data.welcomeHeading,
        welcomeDescription: data.welcomeDescription ?? null,
        submitConfirmationMessage: data.submitConfirmationMessage,
        notificationEmail: data.notificationEmail,
        theme: data.theme,
        isActive: data.isActive,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      })
      .returning();

    await insertQuestionsAndOptions(tx, form.id, data.questions);
    return form;
  });

  res.status(201).json({ form: created });
});

formsRouter.get('/forms/:id', async (req, res) => {
  const adminId = req.admin!.id;
  const formId = req.params.id;

  const form = await db.query.forms.findFirst({
    where: and(eq(forms.id, formId), eq(forms.adminId, adminId)),
    with: {
      questions: {
        orderBy: (q, { asc }) => [asc(q.orderIndex)],
        with: {
          options: {
            orderBy: (o, { asc }) => [asc(o.orderIndex)],
          },
        },
      },
      submission: {
        with: {
          answers: true,
        },
      },
    },
  });

  if (!form) {
    res.status(404).json({ error: 'Form not found.' });
    return;
  }

  res.json({
    form: {
      ...form,
      status: computeFormStatus(form),
    },
  });
});

formsRouter.patch('/forms/:id', async (req, res) => {
  const parsed = patchFormSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid update payload' });
    return;
  }

  const adminId = req.admin!.id;
  const formId = req.params.id;
  const data = parsed.data;

  const existing = await db.query.forms.findFirst({
    where: and(eq(forms.id, formId), eq(forms.adminId, adminId)),
  });

  if (!existing) {
    res.status(404).json({ error: 'Form not found.' });
    return;
  }

  if (data.questions && existing.consumedAt) {
    res.status(409).json({ error: 'Cannot modify questions after a form has been submitted.' });
    return;
  }

  const updated = await db.transaction(async (tx) => {
    const [form] = await tx
      .update(forms)
      .set({
        ...(data.internalTitle !== undefined && { internalTitle: data.internalTitle }),
        ...(data.expectedFirstName !== undefined && {
          expectedFirstName: data.expectedFirstName,
        }),
        ...(data.welcomeHeading !== undefined && { welcomeHeading: data.welcomeHeading }),
        ...(data.welcomeDescription !== undefined && {
          welcomeDescription: data.welcomeDescription,
        }),
        ...(data.submitConfirmationMessage !== undefined && {
          submitConfirmationMessage: data.submitConfirmationMessage,
        }),
        ...(data.notificationEmail !== undefined && {
          notificationEmail: data.notificationEmail,
        }),
        ...(data.theme !== undefined && { theme: data.theme }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.expiresAt !== undefined && {
          expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        }),
        updatedAt: new Date(),
      })
      .where(and(eq(forms.id, formId), eq(forms.adminId, adminId)))
      .returning();

    if (data.questions) {
      await tx.delete(formQuestions).where(eq(formQuestions.formId, formId));
      await insertQuestionsAndOptions(tx, formId, data.questions);
    }

    return form;
  });

  res.json({ form: updated });
});

formsRouter.delete('/forms/:id', async (req, res) => {
  const adminId = req.admin!.id;
  const formId = req.params.id;

  const [deleted] = await db
    .delete(forms)
    .where(and(eq(forms.id, formId), eq(forms.adminId, adminId)))
    .returning({ id: forms.id });

  if (!deleted) {
    res.status(404).json({ error: 'Form not found.' });
    return;
  }

  res.json({ ok: true });
});
