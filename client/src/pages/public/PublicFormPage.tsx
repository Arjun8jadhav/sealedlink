import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Heart,
  Lock,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { apiRequest, ApiError } from '@/lib/api';
import { getThemeConfig } from '@/lib/themes';
import type {
  FormQuestion,
  FormTheme,
  QuestionOption,
} from '@/types/form';

type Stage =
  | 'loading'
  | 'invalid'
  | 'already_submitted'
  | 'welcome'
  | 'name_gate'
  | 'questions'
  | 'ended_no_submit'
  | 'submitted';

interface AnswerDraft {
  value?: string;
  values?: string[];
  note?: string;
}

export function PublicFormPage() {
  const { hashId } = useParams<{ hashId: string }>();

  const [stage, setStage] = useState<Stage>('loading');
  const [statusMessage, setStatusMessage] = useState('');
  const [welcomeHeading, setWelcomeHeading] = useState('');
  const [welcomeDescription, setWelcomeDescription] = useState<string | null>(null);
  const [formTheme, setFormTheme] = useState<FormTheme>('romantic');

  const [firstName, setFirstName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [questions, setQuestions] = useState<FormQuestion[]>([]);
  const [history, setHistory] = useState<number[]>([0]);
  const [answers, setAnswers] = useState<Record<string, AnswerDraft>>({});

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [finalMessage, setFinalMessage] = useState('');

  useEffect(() => {
    if (!hashId) return;
    setStage('loading');
    apiRequest<{
      status: 'valid';
      welcomeHeading: string;
      welcomeDescription: string | null;
      theme?: FormTheme;
    }>(`/api/public/forms/${hashId}`)
      .then((res) => {
        setWelcomeHeading(res.welcomeHeading);
        setWelcomeDescription(res.welcomeDescription);
        if (res.theme) setFormTheme(res.theme);
        setStage('welcome');
      })
      .catch((err) => {
        if (err instanceof ApiError) {
          if (err.status === 409) {
            setStatusMessage(err.message);
            setStage('already_submitted');
            return;
          }
          setStatusMessage(err.message);
        } else {
          setStatusMessage('Unable to load this link.');
        }
        setStage('invalid');
      });
  }, [hashId]);

  const currentIdx = history[history.length - 1] ?? 0;
  const currentQuestion = questions[currentIdx];

  const activeTheme = useMemo(() => {
    const mood =
      stage === 'questions' && currentQuestion?.theme
        ? currentQuestion.theme
        : formTheme;
    return getThemeConfig(mood);
  }, [stage, currentQuestion, formTheme]);

  async function handleVerifyName(e: FormEvent) {
    e.preventDefault();
    if (!hashId) return;
    setNameError(null);
    setVerifying(true);

    try {
      const res = await apiRequest<{
        accessToken: string;
        questions: FormQuestion[];
      }>(`/api/public/forms/${hashId}/verify-name`, {
        method: 'POST',
        body: JSON.stringify({ firstName }),
      });

      setAccessToken(res.accessToken);
      setQuestions(res.questions);
      setHistory([0]);
      setStage('questions');
    } catch (err) {
      setNameError(
        err instanceof ApiError ? err.message : 'Verification failed. Please try again.'
      );
    } finally {
      setVerifying(false);
    }
  }

  async function submitForm(
    draftMap: Record<string, AnswerDraft>,
    customMessage?: string | null
  ) {
    if (!hashId || !accessToken) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const payloadAnswers = Object.entries(draftMap)
        .filter(([, v]) => Boolean(v.value) || (v.values && v.values.length > 0))
        .map(([questionId, v]) => ({
          questionId,
          value: v.value,
          values: v.values,
          note: v.note?.trim() || undefined,
        }));

      const res = await apiRequest<{ ok: boolean; confirmationMessage: string }>(
        `/api/public/forms/${hashId}/submit`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ answers: payloadAnswers }),
        }
      );

      setFinalMessage(customMessage || res.confirmationMessage);
      setStage('submitted');
    } catch (err) {
      setSubmitError(
        err instanceof ApiError ? err.message : 'Failed to submit. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function advanceByAction(
    action: 'next' | 'goto' | 'submit' | 'end_no_submit',
    targetQuestionId: string | null,
    customEndMessage: string | null,
    nextAnswers: Record<string, AnswerDraft>
  ) {
    if (action === 'end_no_submit') {
      setFinalMessage(
        customEndMessage || 'Thank you for your honesty. No response was recorded.'
      );
      setStage('ended_no_submit');
      return;
    }

    if (action === 'submit') {
      void submitForm(nextAnswers, customEndMessage);
      return;
    }

    if (action === 'goto' && targetQuestionId) {
      const targetIdx = questions.findIndex((q) => q.id === targetQuestionId);
      if (targetIdx !== -1) {
        setHistory((prev) => [...prev, targetIdx]);
        return;
      }
    }

    // Default: 'next'
    if (currentIdx + 1 < questions.length) {
      setHistory((prev) => [...prev, currentIdx + 1]);
    } else {
      void submitForm(nextAnswers, customEndMessage);
    }
  }

  function handleSingleSelect(opt: QuestionOption) {
    if (!currentQuestion || submitting) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        value: opt.id,
        note: prev[currentQuestion.id]?.value === opt.id ? prev[currentQuestion.id]?.note : undefined,
      },
    }));
  }

  function handleContinueSingleSelect() {
    if (!currentQuestion || submitting) return;
    const selectedId = answers[currentQuestion.id]?.value;
    const selectedOpt = currentQuestion.options.find((o) => o.id === selectedId);

    if (!selectedOpt) {
      if (currentQuestion.isRequired) return;
      advanceByAction(
        currentQuestion.defaultAction,
        currentQuestion.defaultNextQuestionId,
        currentQuestion.defaultEndMessage,
        answers
      );
      return;
    }

    advanceByAction(
      selectedOpt.actionType,
      selectedOpt.targetQuestionId,
      selectedOpt.customEndMessage,
      answers
    );
  }

  function toggleMultiSelect(optionId: string) {
    if (!currentQuestion) return;
    const existing = answers[currentQuestion.id]?.values ?? [];
    const nextValues = existing.includes(optionId)
      ? existing.filter((id) => id !== optionId)
      : [...existing, optionId];
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: { values: nextValues },
    }));
  }

  function handleContinueQuestion(e: FormEvent) {
    e.preventDefault();
    if (!currentQuestion || submitting) return;

    const draft = answers[currentQuestion.id];
    if (currentQuestion.isRequired) {
      const hasVal =
        currentQuestion.questionType === 'multi_select'
          ? (draft?.values?.length ?? 0) > 0
          : Boolean(draft?.value?.trim());
      if (!hasVal) return;
    }

    advanceByAction(
      currentQuestion.defaultAction,
      currentQuestion.defaultNextQuestionId,
      currentQuestion.defaultEndMessage,
      answers
    );
  }

  function handleBack() {
    if (history.length <= 1 || !currentQuestion?.allowBack) return;
    setHistory((prev) => prev.slice(0, -1));
  }

  const progressPercent =
    questions.length > 0
      ? Math.round(((currentIdx + 1) / questions.length) * 100)
      : 0;

  return (
    <div
      className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-700 ${activeTheme.pageBg}`}
    >
      <div className="w-full max-w-lg">
        {stage === 'loading' && (
          <div className={`rounded-3xl p-8 text-center ${activeTheme.cardBg}`}>
            <p className={`text-sm ${activeTheme.mutedText}`}>Opening your invitation...</p>
          </div>
        )}

        {(stage === 'invalid' || stage === 'already_submitted') && (
          <div className={`rounded-3xl p-8 text-center space-y-4 animate-fade-slide ${activeTheme.cardBg}`}>
            <div className="mx-auto h-12 w-12 rounded-2xl bg-white/10 flex items-center justify-center">
              {stage === 'already_submitted' ? (
                <CheckCircle2 className="h-6 w-6" />
              ) : (
                <AlertCircle className="h-6 w-6" />
              )}
            </div>
            <h1 className={`text-xl font-semibold ${activeTheme.headingText}`}>
              {stage === 'already_submitted' ? 'Already Completed' : 'Link Unavailable'}
            </h1>
            <p className={`text-sm leading-relaxed ${activeTheme.bodyText}`}>
              {statusMessage}
            </p>
          </div>
        )}

        {stage === 'welcome' && (
          <div className={`rounded-3xl p-8 sm:p-10 space-y-6 animate-fade-slide ${activeTheme.cardBg}`}>
            <div className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${activeTheme.badgeBg}`}>
              <Sparkles className="h-3.5 w-3.5" />
              Private Invitation
            </div>

            <div className="space-y-3">
              <h1 className={`text-2xl sm:text-3xl font-semibold tracking-tight ${activeTheme.headingText}`}>
                {welcomeHeading}
              </h1>
              {welcomeDescription && (
                <p className={`text-sm sm:text-base leading-relaxed ${activeTheme.bodyText}`}>
                  {welcomeDescription}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setStage('name_gate')}
              className={`w-full h-12 rounded-2xl font-medium text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${activeTheme.accentButton}`}
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {stage === 'name_gate' && (
          <form
            onSubmit={handleVerifyName}
            className={`rounded-3xl p-8 sm:p-10 space-y-5 animate-fade-slide ${activeTheme.cardBg}`}
          >
            <div className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${activeTheme.badgeBg}`}>
              <Lock className="h-3.5 w-3.5" />
              Quick Verification
            </div>

            <div className="space-y-2">
              <h2 className={`text-xl sm:text-2xl font-semibold ${activeTheme.headingText}`}>
                Before we begin, could you tell me your first name?
              </h2>
              <p className={`text-xs ${activeTheme.mutedText}`}>
                This link was made for one specific person.
              </p>
            </div>

            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Your first name"
              autoFocus
              required
              className={`w-full h-12 rounded-2xl border px-4 text-sm outline-none transition-all ${activeTheme.inputClass}`}
            />

            {nameError && (
              <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3.5 py-2.5">
                {nameError}
              </p>
            )}

            <button
              type="submit"
              disabled={verifying}
              className={`w-full h-12 rounded-2xl font-medium text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 ${activeTheme.accentButton}`}
            >
              {verifying ? 'Checking...' : 'Unlock'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {stage === 'questions' && currentQuestion && (
          <div
            key={currentQuestion.id}
            className={`rounded-3xl p-7 sm:p-9 space-y-6 animate-fade-slide ${activeTheme.cardBg}`}
          >
            {/* Subtle Progress */}
            <div className="space-y-2">
              <div className={`flex items-center justify-between text-xs ${activeTheme.mutedText}`}>
                <span>
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span>{progressPercent}%</span>
              </div>
              <div className={`h-1.5 w-full rounded-full overflow-hidden ${activeTheme.progressTrack}`}>
                <div
                  className={`h-full rounded-full transition-all duration-500 ${activeTheme.progressFill}`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <h2 className={`text-xl sm:text-2xl font-semibold leading-snug ${activeTheme.headingText}`}>
                {currentQuestion.questionText}
              </h2>
              {currentQuestion.description && (
                <p className={`text-sm leading-relaxed ${activeTheme.bodyText}`}>
                  {currentQuestion.description}
                </p>
              )}
            </div>

            {submitError && (
              <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3.5 py-2.5">
                {submitError}
              </p>
            )}

            {currentQuestion.questionType === 'single_select' && (() => {
              const selectedId = answers[currentQuestion.id]?.value;
              const selectedOpt = currentQuestion.options.find((o) => o.id === selectedId);
              const willSubmit =
                selectedOpt?.actionType === 'submit' ||
                (!selectedOpt && currentQuestion.defaultAction === 'submit') ||
                (selectedOpt?.actionType === 'next' && currentIdx === questions.length - 1);
              const willEndNoSubmit = selectedOpt?.actionType === 'end_no_submit';
              const isDisabled = submitting || (currentQuestion.isRequired && !selectedOpt);

              return (
                <div className="space-y-4">
                  <div className="space-y-2.5">
                    {currentQuestion.options.map((opt) => {
                      const isSelected = selectedId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={submitting}
                          onClick={() => handleSingleSelect(opt)}
                          className={`w-full text-left rounded-2xl border px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-between cursor-pointer ${
                            isSelected ? activeTheme.optionSelected : activeTheme.optionBase
                          }`}
                        >
                          <span>{opt.label}</span>
                          {isSelected && <Check className="h-4 w-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {willSubmit && selectedOpt && (
                    <div className="space-y-1.5 pt-1 animate-fade-slide">
                      <label className={`block text-xs font-medium ${activeTheme.mutedText}`}>
                        Add an optional note before submitting
                      </label>
                      <textarea
                        rows={3}
                        maxLength={2000}
                        value={answers[currentQuestion.id]?.note ?? ''}
                        onChange={(e) =>
                          setAnswers((prev) => ({
                            ...prev,
                            [currentQuestion.id]: {
                              ...prev[currentQuestion.id],
                              note: e.target.value,
                            },
                          }))
                        }
                        placeholder="Say anything you'd like (completely optional)..."
                        className={`w-full rounded-2xl border p-3.5 text-sm outline-none transition-all ${activeTheme.inputClass}`}
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={handleContinueSingleSelect}
                    className={`w-full h-12 rounded-2xl font-medium text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${activeTheme.accentButton}`}
                  >
                    {submitting
                      ? 'Sending...'
                      : willSubmit
                        ? 'Submit'
                        : willEndNoSubmit
                          ? 'Finish'
                          : 'Next'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              );
            })()}

            {currentQuestion.questionType !== 'single_select' && (
              <form onSubmit={handleContinueQuestion} className="space-y-4">
                {currentQuestion.questionType === 'multi_select' && (
                  <div className="space-y-2.5">
                    {currentQuestion.options.map((opt) => {
                      const selected =
                        answers[currentQuestion.id]?.values?.includes(opt.id) ?? false;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleMultiSelect(opt.id)}
                          className={`w-full text-left rounded-2xl border px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-between cursor-pointer ${
                            selected ? activeTheme.optionSelected : activeTheme.optionBase
                          }`}
                        >
                          <span>{opt.label}</span>
                          {selected && <Check className="h-4 w-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {currentQuestion.questionType === 'text' && (
                  <textarea
                    rows={4}
                    required={currentQuestion.isRequired}
                    value={answers[currentQuestion.id]?.value ?? ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentQuestion.id]: { value: e.target.value },
                      }))
                    }
                    placeholder="Write your answer here..."
                    className={`w-full rounded-2xl border p-4 text-sm outline-none transition-all ${activeTheme.inputClass}`}
                  />
                )}

                {(currentQuestion.questionType === 'date' ||
                  currentQuestion.questionType === 'time' ||
                  currentQuestion.questionType === 'datetime') && (
                  <input
                    type={
                      currentQuestion.questionType === 'datetime'
                        ? 'datetime-local'
                        : currentQuestion.questionType
                    }
                    required={currentQuestion.isRequired}
                    value={answers[currentQuestion.id]?.value ?? ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentQuestion.id]: { value: e.target.value },
                      }))
                    }
                    className={`w-full h-12 rounded-2xl border px-4 text-sm outline-none transition-all ${activeTheme.inputClass}`}
                  />
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full h-12 rounded-2xl font-medium text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 ${activeTheme.accentButton}`}
                >
                  {submitting
                    ? 'Sending...'
                    : currentQuestion.defaultAction === 'submit' ||
                        currentIdx === questions.length - 1
                      ? 'Submit'
                      : 'Continue'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {history.length > 1 && currentQuestion.allowBack && (
              <button
                type="button"
                onClick={handleBack}
                className={`inline-flex items-center gap-1.5 text-xs transition-opacity hover:opacity-100 opacity-75 cursor-pointer ${activeTheme.mutedText}`}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
          </div>
        )}

        {(stage === 'submitted' || stage === 'ended_no_submit') && (
          <div className={`rounded-3xl p-8 sm:p-10 text-center space-y-4 animate-fade-slide ${activeTheme.cardBg}`}>
            <div className="mx-auto h-14 w-14 rounded-2xl bg-white/15 flex items-center justify-center">
              {stage === 'submitted' ? (
                <Heart className="h-7 w-7" />
              ) : (
                <Sparkles className="h-7 w-7" />
              )}
            </div>
            <h1 className={`text-2xl font-semibold ${activeTheme.headingText}`}>
              {stage === 'submitted' ? 'Thank You' : 'All Set'}
            </h1>
            <p className={`text-sm sm:text-base leading-relaxed ${activeTheme.bodyText}`}>
              {finalMessage}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
