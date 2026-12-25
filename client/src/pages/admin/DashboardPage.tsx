import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  LogOut,
  Plus,
  Power,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import type { AdminFormSummary, FormStatus, OverviewResponse } from '@/types/form';

function statusBadge(status: FormStatus) {
  switch (status) {
    case 'active':
      return <Badge variant="success">Active</Badge>;
    case 'submitted':
      return <Badge variant="default">Submitted</Badge>;
    case 'expired':
      return <Badge variant="warning">Expired</Badge>;
    case 'disabled':
      return <Badge variant="muted">Disabled</Badge>;
  }
}

export function DashboardPage() {
  const { admin, logout } = useAuth();
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [forms, setForms] = useState<AdminFormSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function loadData() {
    setLoading(true);
    try {
      const [ov, list] = await Promise.all([
        apiRequest<OverviewResponse>('/api/admin/overview'),
        apiRequest<{ forms: AdminFormSummary[] }>('/api/admin/forms'),
      ]);
      setOverview(ov);
      setForms(list.forms);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  function copyLink(hashId: string, id: string) {
    const url = `${window.location.origin}/p/${hashId}`;
    void navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function toggleActive(form: AdminFormSummary) {
    await apiRequest(`/api/admin/forms/${form.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !form.isActive }),
    });
    await loadData();
  }

  async function deleteForm(form: AdminFormSummary) {
    if (!window.confirm(`Delete "${form.internalTitle}"? This cannot be undone.`)) {
      return;
    }
    await apiRequest(`/api/admin/forms/${form.id}`, { method: 'DELETE' });
    await loadData();
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-stone-900 text-white flex items-center justify-center">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <span className="font-semibold text-stone-900">SealedLink</span>
              <span className="ml-2 text-xs text-stone-400">Hi, {admin?.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/admin/forms/new">
              <Button size="sm">
                <Plus className="h-4 w-4" />
                New Form
              </Button>
            </Link>
            <Button variant="ghost" size="sm" onClick={() => void logout()}>
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 space-y-8">
        {overview && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="p-4">
              <p className="text-xs text-stone-500">Total Forms</p>
              <p className="mt-1 text-2xl font-semibold text-stone-900">
                {overview.stats.total}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-stone-500">Active</p>
              <p className="mt-1 text-2xl font-semibold text-emerald-700">
                {overview.stats.active}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-stone-500">Submitted</p>
              <p className="mt-1 text-2xl font-semibold text-stone-900">
                {overview.stats.submitted}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-stone-500">Expired / Disabled</p>
              <p className="mt-1 text-2xl font-semibold text-stone-500">
                {overview.stats.expiredOrDisabled}
              </p>
            </Card>
          </div>
        )}

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-stone-900">Your Private Forms</h2>
          </div>

          {loading ? (
            <Card className="p-8 text-center text-sm text-stone-500">Loading forms...</Card>
          ) : forms.length === 0 ? (
            <Card className="p-10 text-center space-y-3">
              <p className="text-sm text-stone-600">
                You haven&apos;t created any private forms yet.
              </p>
              <Link to="/admin/forms/new" className="inline-block">
                <Button>
                  <Plus className="h-4 w-4" />
                  Create your first form
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="space-y-3">
              {forms.map((form) => (
                <Card key={form.id} className="p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-medium text-stone-900 truncate">
                          {form.internalTitle}
                        </h3>
                        {statusBadge(form.status)}
                        {form.openedAt && !form.submission && (
                          <Badge variant="warning">Opened</Badge>
                        )}
                      </div>
                      <p className="text-xs text-stone-500">
                        For <span className="font-medium text-stone-700">{form.expectedFirstName}</span>
                        {' · '}
                        Created {new Date(form.createdAt).toLocaleDateString()}
                        {form.openedAt && !form.submission && (
                          <>
                            {' · '}
                            Opened {new Date(form.openedAt).toLocaleString()}
                          </>
                        )}
                        {form.submission && (
                          <>
                            {' · '}
                            Submitted {new Date(form.submission.submittedAt).toLocaleString()}
                          </>
                        )}
                      </p>
                      <p className="text-xs text-stone-400 font-mono truncate">
                        /p/{form.hashId}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyLink(form.hashId, form.id)}
                      >
                        {copiedId === form.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Link
                          </>
                        )}
                      </Button>

                      <a
                        href={`/p/${form.hashId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex"
                      >
                        <Button variant="ghost" size="icon" title="Open link">
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </a>

                      {form.submission ? (
                        <Link to={`/admin/forms/${form.id}/response`}>
                          <Button size="sm" variant="outline">
                            <Eye className="h-3.5 w-3.5" />
                            View Response
                          </Button>
                        </Link>
                      ) : (
                        <>
                          <Link to={`/admin/forms/${form.id}/edit`}>
                            <Button variant="ghost" size="icon" title="Edit form">
                              <Edit3 className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={form.isActive ? 'Disable form' : 'Enable form'}
                            onClick={() => void toggleActive(form)}
                          >
                            <Power
                              className={`h-4 w-4 ${
                                form.isActive ? 'text-emerald-600' : 'text-stone-400'
                              }`}
                            />
                          </Button>
                        </>
                      )}

                      <Button
                        variant="ghost"
                        size="icon"
                        title="Delete form"
                        onClick={() => void deleteForm(form)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
