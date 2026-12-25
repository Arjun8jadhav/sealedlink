import { ArrowLeft, CheckCircle2, Mail, MailWarning } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/api';
import type { AdminFormDetail, StoredAnswerValue } from '@/types/form';

function formatAnswer(val: StoredAnswerValue): string {
  if (val.selectedLabels && val.selectedLabels.length > 0) {
    return val.selectedLabels.join(', ');
  }
  if (val.values && val.values.length > 0) {
    return val.values.join(', ');
  }
  return val.value || '—';
}

export function ResponseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<AdminFormDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    apiRequest<{ form: AdminFormDetail }>(`/api/admin/forms/${id}`)
      .then((res) => setForm(res.form))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-sm text-stone-500">
        Loading response...
      </div>
    );
  }

  if (!form || !form.submission) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 gap-3 p-4">
        <p className="text-sm text-stone-600">No submission found for this form yet.</p>
        <Link to="/admin">
          <Button variant="outline">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const sub = form.submission;

  return (
    <div className="min-h-screen bg-stone-50 pb-16">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-3.5 flex items-center gap-3">
          <Link to="/admin">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="font-semibold text-stone-900">{form.internalTitle}</h1>
            <p className="text-xs text-stone-500">Submitted Response</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-6 space-y-4">
        <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span className="font-medium text-stone-900">
                Answered by {sub.verifiedFirstName}
              </span>
            </div>
            <p className="text-xs text-stone-500">
              Submitted on {new Date(sub.submittedAt).toLocaleString()}
            </p>
          </div>

          {sub.emailSentAt ? (
            <Badge variant="success" className="gap-1.5">
              <Mail className="h-3 w-3" />
              Email delivered
            </Badge>
          ) : (
            <Badge variant="warning" className="gap-1.5" title={sub.emailError ?? ''}>
              <MailWarning className="h-3 w-3" />
              {sub.emailError ? 'Email skipped (saved here)' : 'Email pending'}
            </Badge>
          )}
        </Card>

        <Card className="divide-y divide-stone-100">
          {(sub.answers ?? []).map((ans) => (
            <div key={ans.id} className="p-5 space-y-1.5">
              <p className="text-xs font-medium text-stone-500">{ans.questionSnapshot}</p>
              <p className="text-base font-medium text-stone-900">
                {formatAnswer(ans.answerValue)}
              </p>
              {ans.answerValue.note && (
                <p className="text-sm text-stone-600 bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 mt-2">
                  {ans.answerValue.note}
                </p>
              )}
            </div>
          ))}
        </Card>
      </main>
    </div>
  );
}
