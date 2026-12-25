import { eq } from 'drizzle-orm';
import { Resend } from 'resend';
import { env } from '../../config/env.js';
import { db } from '../../db/index.js';
import { formSubmissions, type StoredAnswerValue } from '../../db/schema.js';

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export interface NotificationAnswerItem {
  questionText: string;
  answerValue: StoredAnswerValue;
}

export interface SendSubmissionEmailParams {
  submissionId: string;
  toEmail: string;
  formTitle: string;
  verifiedFirstName: string;
  submittedAt: Date;
  answers: NotificationAnswerItem[];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatAnswer(answer: StoredAnswerValue): string {
  const base =
    answer.selectedLabels && answer.selectedLabels.length > 0
      ? answer.selectedLabels.join(', ')
      : answer.values && answer.values.length > 0
        ? answer.values.join(', ')
        : (answer.value ?? '—');

  return answer.note ? `${base} (Note: ${answer.note})` : base;
}

/**
 * Sends a non-blocking email notification for a completed submission and logs
 * delivery status back onto `form_submissions`.
 */
export async function sendSubmissionNotification(params: SendSubmissionEmailParams): Promise<void> {
  if (!resend) {
    await db
      .update(formSubmissions)
      .set({ emailError: 'RESEND_API_KEY is not configured' })
      .where(eq(formSubmissions.id, params.submissionId));
    return;
  }

  const rowsHtml = params.answers
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#111827;vertical-align:top;width:40%;">
          ${escapeHtml(item.questionText)}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#374151;vertical-align:top;">
          ${escapeHtml(formatAnswer(item.answerValue))}
        </td>
      </tr>`
    )
    .join('');

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111827;">
      <h2 style="margin:0 0 8px;">New Form Response: ${escapeHtml(params.formTitle)}</h2>
      <p style="margin:0 0 20px;color:#4b5563;font-size:14px;">
        <strong>Recipient:</strong> ${escapeHtml(params.verifiedFirstName)} &bull;
        <strong>Submitted:</strong> ${params.submittedAt.toUTCString()}
      </p>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;

  try {
    const { error } = await resend.emails.send({
      from: env.RESEND_FROM_EMAIL,
      to: params.toEmail,
      subject: `New response from ${params.verifiedFirstName} — ${params.formTitle}`,
      html,
    });

    if (error) {
      await db
        .update(formSubmissions)
        .set({ emailError: error.message })
        .where(eq(formSubmissions.id, params.submissionId));
      return;
    }

    await db
      .update(formSubmissions)
      .set({ emailSentAt: new Date(), emailError: null })
      .where(eq(formSubmissions.id, params.submissionId));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown email error';
    await db
      .update(formSubmissions)
      .set({ emailError: message })
      .where(eq(formSubmissions.id, params.submissionId));
  }
}
