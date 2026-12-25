import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Palette,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, ApiError } from '@/lib/api';
import { FORM_THEMES } from '@/lib/themes';
import type {
  AdminFormDetail,
  FormTheme,
  NavigationAction,
  QuestionType,
} from '@/types/form';

interface BuilderOption {
  label: string;
  actionType: NavigationAction;
  targetQuestionKey: string | null;
  customEndMessage: string;
}

interface BuilderQuestion {
  clientKey: string;
  questionText: string;
  description: string;
  questionType: QuestionType;
  isRequired: boolean;
  allowBack: boolean;
  theme: FormTheme | null;
  defaultAction: NavigationAction;
  defaultNextQuestionKey: string | null;
  defaultEndMessage: string;
  options: BuilderOption[];
}

function makeKey() {
  return `q_${Math.random().toString(36).slice(2, 9)}`;
}

function createEmptyQuestion(): BuilderQuestion {
  return {
    clientKey: makeKey(),
    questionText: '',
    description: '',
    questionType: 'single_select',
    isRequired: true,
    allowBack: true,
    theme: null,
    defaultAction: 'next',
    defaultNextQuestionKey: null,
    defaultEndMessage: '',
    options: [
      { label: 'Yes', actionType: 'next', targetQuestionKey: null, customEndMessage: '' },
      { label: 'No', actionType: 'submit', targetQuestionKey: null, customEndMessage: '' },
    ],
  };
}

export function FormBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { admin } = useAuth();

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [internalTitle, setInternalTitle] = useState('');
  const [expectedFirstName, setExpectedFirstName] = useState('');
  const [welcomeHeading, setWelcomeHeading] = useState('A quick private note for you');
  const [welcomeDescription, setWelcomeDescription] = useState('');
  const [submitConfirmationMessage, setSubmitConfirmationMessage] = useState(
    'Thank you for answering honestly.'
  );
  const [notificationEmail, setNotificationEmail] = useState(admin?.email ?? '');
  const [theme, setTheme] = useState<FormTheme>('romantic');
  const [isActive, setIsActive] = useState(true);
  const [expiresAt, setExpiresAt] = useState('');
  const [questions, setQuestions] = useState<BuilderQuestion[]>([createEmptyQuestion()]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiRequest<{ form: AdminFormDetail }>(`/api/admin/forms/${id}`)
      .then(({ form }) => {
        setInternalTitle(form.internalTitle);
        setExpectedFirstName(form.expectedFirstName);
        setWelcomeHeading(form.welcomeHeading);
        setWelcomeDescription(form.welcomeDescription ?? '');
        setSubmitConfirmationMessage(form.submitConfirmationMessage);
        setNotificationEmail(form.notificationEmail);
        setTheme(form.theme ?? 'romantic');
        setIsActive(form.isActive);
        setExpiresAt(form.expiresAt ? form.expiresAt.slice(0, 16) : '');

        const idToKey = new Map(form.questions.map((q) => [q.id, q.id]));
        setQuestions(
          form.questions.map((q) => ({
            clientKey: q.id,
            questionText: q.questionText,
            description: q.description ?? '',
            questionType: q.questionType,
            isRequired: q.isRequired,
            allowBack: q.allowBack,
            theme: q.theme ?? null,
            defaultAction: q.defaultAction,
            defaultNextQuestionKey: q.defaultNextQuestionId
              ? (idToKey.get(q.defaultNextQuestionId) ?? null)
              : null,
            defaultEndMessage: q.defaultEndMessage ?? '',
            options: q.options.map((o) => ({
              label: o.label,
              actionType: o.actionType,
              targetQuestionKey: o.targetQuestionId
                ? (idToKey.get(o.targetQuestionId) ?? null)
                : null,
              customEndMessage: o.customEndMessage ?? '',
            })),
          }))
        );
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Failed to load form.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  function updateQuestion(index: number, patch: Partial<BuilderQuestion>) {
    setQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, ...patch } : q))
    );
  }

  function moveQuestion(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removeQuestion(index: number) {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload = {
        internalTitle,
        expectedFirstName,
        welcomeHeading,
        welcomeDescription: welcomeDescription || null,
        submitConfirmationMessage,
        notificationEmail,
        theme,
        isActive,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        questions: questions.map((q) => ({
          clientKey: q.clientKey,
          questionText: q.questionText,
          description: q.description || null,
          questionType: q.questionType,
          isRequired: q.isRequired,
          allowBack: q.allowBack,
          theme: q.theme,
          defaultAction: q.defaultAction,
          defaultNextQuestionKey:
            q.defaultAction === 'goto' ? q.defaultNextQuestionKey : null,
          defaultEndMessage: q.defaultEndMessage || null,
          options:
            q.questionType === 'single_select' || q.questionType === 'multi_select'
              ? q.options.map((o) => ({
                  label: o.label,
                  actionType: o.actionType,
                  targetQuestionKey:
                    o.actionType === 'goto' ? o.targetQuestionKey : null,
                  customEndMessage: o.customEndMessage || null,
                }))
              : [],
        })),
      };

      if (isEditing && id) {
        await apiRequest(`/api/admin/forms/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/admin/forms', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      navigate('/admin');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save form.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-sm text-stone-500">
        Loading form...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 pb-16">
      <header className="border-b border-stone-200 bg-white sticky top-0 z-10">
        <div className="mx-auto max-w-4xl px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/admin">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <h1 className="font-semibold text-stone-900">
              {isEditing ? 'Edit Private Form' : 'Create Private Form'}
            </h1>
          </div>
          <Button type="submit" form="form-builder" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Form'}
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-6">
        <form id="form-builder" onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Basic Settings */}
          <Card className="p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wider">
              1. Form & Recipient Settings
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Internal Form Title *
                </label>
                <Input
                  value={internalTitle}
                  onChange={(e) => setInternalTitle(e.target.value)}
                  placeholder="Coffee date ask — Sarah"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Recipient Expected First Name *
                </label>
                <Input
                  value={expectedFirstName}
                  onChange={(e) => setExpectedFirstName(e.target.value)}
                  placeholder="Sarah"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Notification Email *
                </label>
                <Input
                  type="email"
                  value={notificationEmail}
                  onChange={(e) => setNotificationEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Expiration (Optional)
                </label>
                <Input
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1.5">
                Welcome Heading *
              </label>
              <Input
                value={welcomeHeading}
                onChange={(e) => setWelcomeHeading(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1.5">
                Welcome Description
              </label>
              <Textarea
                value={welcomeDescription}
                onChange={(e) => setWelcomeDescription(e.target.value)}
                placeholder="I made this little private page just for you. Take your time."
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1.5">
                Submit Confirmation Message *
              </label>
              <Textarea
                value={submitConfirmationMessage}
                onChange={(e) => setSubmitConfirmationMessage(e.target.value)}
                required
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-stone-300"
              />
              Form is active
            </label>
          </Card>

          {/* Theme / Mood Picker */}
          <Card className="p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-stone-700" />
              <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wider">
                2. Default Mood & Color Theme
              </h2>
            </div>
            <p className="text-xs text-stone-500">
              Sets the atmosphere for the welcome screen and questions (you can also override the mood on any specific question below).
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
              {(Object.keys(FORM_THEMES) as FormTheme[]).map((key) => {
                const cfg = FORM_THEMES[key];
                const selected = theme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTheme(key)}
                    className={`rounded-xl p-3 text-left border transition-all cursor-pointer ${
                      selected
                        ? 'border-stone-900 ring-2 ring-stone-900/20 bg-stone-50'
                        : 'border-stone-200 hover:border-stone-300 bg-white'
                    }`}
                  >
                    <div className={`h-8 w-full rounded-lg mb-2 ${cfg.pageBg}`} />
                    <div className="text-xs font-semibold text-stone-900">{cfg.label}</div>
                    <div className="text-[11px] text-stone-500 line-clamp-1">{cfg.tagline}</div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Questions */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900 uppercase tracking-wider">
                3. Questions & Conditional Flow
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setQuestions((prev) => [...prev, createEmptyQuestion()])}
              >
                <Plus className="h-4 w-4" />
                Add Question
              </Button>
            </div>

            {questions.map((q, qIdx) => (
              <Card key={q.clientKey} className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-500">
                    Question {qIdx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => moveQuestion(qIdx, -1)}
                      disabled={qIdx === 0}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => moveQuestion(qIdx, 1)}
                      disabled={qIdx === questions.length - 1}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeQuestion(qIdx)}
                      disabled={questions.length <= 1}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Question Text *
                    </label>
                    <Input
                      value={q.questionText}
                      onChange={(e) =>
                        updateQuestion(qIdx, { questionText: e.target.value })
                      }
                      placeholder="Would you like to grab dinner with me?"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Question Type
                    </label>
                    <select
                      value={q.questionType}
                      onChange={(e) =>
                        updateQuestion(qIdx, {
                          questionType: e.target.value as QuestionType,
                        })
                      }
                      className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm"
                    >
                      <option value="single_select">Single Selection</option>
                      <option value="multi_select">Multiple Selection</option>
                      <option value="text">Text Input</option>
                      <option value="date">Date Selection</option>
                      <option value="time">Time Selection</option>
                      <option value="datetime">Date & Time</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Optional Subtitle / Note
                    </label>
                    <Input
                      value={q.description}
                      onChange={(e) =>
                        updateQuestion(qIdx, { description: e.target.value })
                      }
                      placeholder="No pressure at all..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Question Mood Override
                    </label>
                    <select
                      value={q.theme ?? ''}
                      onChange={(e) =>
                        updateQuestion(qIdx, {
                          theme: (e.target.value || null) as FormTheme | null,
                        })
                      }
                      className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm"
                    >
                      <option value="">Inherit form theme ({FORM_THEMES[theme].label})</option>
                      {(Object.keys(FORM_THEMES) as FormTheme[]).map((k) => (
                        <option key={k} value={k}>
                          {FORM_THEMES[k].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-5 text-xs text-stone-700">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={q.isRequired}
                      onChange={(e) =>
                        updateQuestion(qIdx, { isRequired: e.target.checked })
                      }
                    />
                    Required
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={q.allowBack}
                      onChange={(e) =>
                        updateQuestion(qIdx, { allowBack: e.target.checked })
                      }
                    />
                    Allow navigating back
                  </label>
                </div>

                {/* Options for single_select / multi_select */}
                {(q.questionType === 'single_select' ||
                  q.questionType === 'multi_select') && (
                  <div className="space-y-2.5 pt-2 border-t border-stone-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-stone-700">
                        Answer Options {q.questionType === 'single_select' && '& Branching'}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          updateQuestion(qIdx, {
                            options: [
                              ...q.options,
                              {
                                label: '',
                                actionType: 'next',
                                targetQuestionKey: null,
                                customEndMessage: '',
                              },
                            ],
                          })
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Option
                      </Button>
                    </div>

                    {q.options.map((opt, optIdx) => (
                      <div
                        key={optIdx}
                        className="rounded-xl bg-stone-50 p-3 border border-stone-200 space-y-2"
                      >
                        <div className="flex flex-col sm:flex-row gap-2">
                          <Input
                            value={opt.label}
                            onChange={(e) => {
                              const nextOpts = q.options.map((o, i) =>
                                i === optIdx ? { ...o, label: e.target.value } : o
                              );
                              updateQuestion(qIdx, { options: nextOpts });
                            }}
                            placeholder={`Option ${optIdx + 1}`}
                            required
                          />

                          {q.questionType === 'single_select' && (
                            <select
                              value={opt.actionType}
                              onChange={(e) => {
                                const nextOpts = q.options.map((o, i) =>
                                  i === optIdx
                                    ? {
                                        ...o,
                                        actionType: e.target.value as NavigationAction,
                                      }
                                    : o
                                );
                                updateQuestion(qIdx, { options: nextOpts });
                              }}
                              className="h-10 rounded-xl border border-stone-200 bg-white px-3 text-xs sm:w-48"
                            >
                              <option value="next">Continue to next</option>
                              <option value="goto">Jump to question...</option>
                              <option value="submit">Submit immediately</option>
                              <option value="end_no_submit">End without submitting</option>
                            </select>
                          )}

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={q.options.length <= 1}
                            onClick={() =>
                              updateQuestion(qIdx, {
                                options: q.options.filter((_, i) => i !== optIdx),
                              })
                            }
                          >
                            <Trash2 className="h-4 w-4 text-stone-400" />
                          </Button>
                        </div>

                        {q.questionType === 'single_select' && opt.actionType === 'goto' && (
                          <select
                            value={opt.targetQuestionKey ?? ''}
                            onChange={(e) => {
                              const nextOpts = q.options.map((o, i) =>
                                i === optIdx
                                  ? { ...o, targetQuestionKey: e.target.value || null }
                                  : o
                              );
                              updateQuestion(qIdx, { options: nextOpts });
                            }}
                            className="h-9 w-full rounded-lg border border-stone-200 bg-white px-3 text-xs"
                          >
                            <option value="">Select target question...</option>
                            {questions.map((targetQ, tIdx) =>
                              targetQ.clientKey !== q.clientKey ? (
                                <option key={targetQ.clientKey} value={targetQ.clientKey}>
                                  Q{tIdx + 1}: {targetQ.questionText || '(Untitled)'}
                                </option>
                              ) : null
                            )}
                          </select>
                        )}

                        {q.questionType === 'single_select' &&
                          (opt.actionType === 'submit' ||
                            opt.actionType === 'end_no_submit') && (
                            <Input
                              value={opt.customEndMessage}
                              onChange={(e) => {
                                const nextOpts = q.options.map((o, i) =>
                                  i === optIdx
                                    ? { ...o, customEndMessage: e.target.value }
                                    : o
                                );
                                updateQuestion(qIdx, { options: nextOpts });
                              }}
                              placeholder="Optional custom ending message for this choice..."
                              className="h-9 text-xs"
                            />
                          )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Default action for non-single_select types */}
                {q.questionType !== 'single_select' && (
                  <div className="pt-2 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">
                        After Answering
                      </label>
                      <select
                        value={q.defaultAction}
                        onChange={(e) =>
                          updateQuestion(qIdx, {
                            defaultAction: e.target.value as NavigationAction,
                          })
                        }
                        className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs"
                      >
                        <option value="next">Continue to next</option>
                        <option value="goto">Jump to question...</option>
                        <option value="submit">Submit response</option>
                      </select>
                    </div>
                    {q.defaultAction === 'goto' && (
                      <div>
                        <label className="block text-xs font-medium text-stone-700 mb-1">
                          Target Question
                        </label>
                        <select
                          value={q.defaultNextQuestionKey ?? ''}
                          onChange={(e) =>
                            updateQuestion(qIdx, {
                              defaultNextQuestionKey: e.target.value || null,
                            })
                          }
                          className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs"
                        >
                          <option value="">Select target question...</option>
                          {questions.map((targetQ, tIdx) =>
                            targetQ.clientKey !== q.clientKey ? (
                              <option key={targetQ.clientKey} value={targetQ.clientKey}>
                                Q{tIdx + 1}: {targetQ.questionText || '(Untitled)'}
                              </option>
                            ) : null
                          )}
                        </select>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </form>
      </main>
    </div>
  );
}
