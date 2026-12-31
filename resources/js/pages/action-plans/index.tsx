import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Calendar,
    CheckCircle2,
    Clock,
    Eye,
    FileCheck2,
    Lock,
    PenTool,
    Printer,
    Save,
    Search,
    Send,
    Trash2,
    XCircle,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import ActionPlanSheet, {
    type ActionPlanData,
    type ActionPlanItemData,
} from '@/components/action-plan-sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getBanglaMonthName, toBanglaDigits } from '@/lib/bangla';
import type { Auth } from '@/types';

type PlanSummary = Omit<ActionPlanData, 'items' | 'can_edit_plan'>;

type BranchOption = {
    id: number;
    name: string;
    branch_code?: string | null;
};

type Props = {
    isAdmin: boolean;
    year: number;
    month: number;
    // Admin props
    plans?: PlanSummary[];
    branches?: BranchOption[];
    filters?: {
        status: string;
        branch_id: number | string;
        search: string;
    };
    stats?: {
        submitted: number;
        approved: number;
        rejected: number;
        draft: number;
    };
    // Employee props
    plan?: ActionPlanData | null;
    historyPlans?: Array<{
        id: number;
        year: number;
        month: number;
        status: string;
        submitted_at?: string | null;
        approved_at?: string | null;
    }>;
};

function StatusBadge({ status }: { status: string }) {
    switch (status) {
        case 'approved':
            return (
                <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                    <CheckCircle2 className="size-3 mr-1" />
                    অনুমোদিত (Approved)
                </Badge>
            );
        case 'submitted':
            return (
                <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30">
                    <Clock className="size-3 mr-1" />
                    অনুমোদনের অপেক্ষায় (Pending)
                </Badge>
            );
        case 'rejected':
            return (
                <Badge variant="destructive">
                    <XCircle className="size-3 mr-1" />
                    সংশোধন প্রয়োজন (Rejected)
                </Badge>
            );
        default:
            return (
                <Badge variant="secondary">
                    খসড়া (Draft)
                </Badge>
            );
    }
}

export default function ActionPlansIndex({
    isAdmin,
    year,
    month,
    plans = [],
    branches = [],
    filters,
    stats,
    plan = null,
    historyPlans = [],
}: Props) {
    const { auth, errors } = usePage<{ auth: Auth; errors: Record<string, string> }>().props;
    const user = auth?.user;

    const [selectedYear, setSelectedYear] = useState(year);
    const [selectedMonth, setSelectedMonth] = useState(month);

    // Admin filter state
    const [statusFilter, setStatusFilter] = useState(filters?.status ?? 'all');
    const [branchFilter, setBranchFilter] = useState(String(filters?.branch_id ?? ''));
    const [searchQuery, setSearchQuery] = useState(filters?.search ?? '');
    const [rejectModalPlan, setRejectModalPlan] = useState<PlanSummary | null>(null);
    const [rejectionReason, setRejectionReason] = useState('');
    const [actionBusy, setActionBusy] = useState(false);

    // Employee plan items state
    const [itemsState, setItemsState] = useState<ActionPlanItemData[]>(plan?.items ?? []);
    const [savingPlan, setSavingPlan] = useState(false);
    const [savingOutcomeId, setSavingOutcomeId] = useState<number | null>(null);
    const [todayOutcomeText, setTodayOutcomeText] = useState('');

    useEffect(() => {
        setItemsState(plan?.items ?? []);
        const todayIso = new Date().toISOString().slice(0, 10);
        const todayItem = (plan?.items ?? []).find((i) => i.plan_date === todayIso);
        setTodayOutcomeText(todayItem?.work_outcome ?? '');
    }, [plan]);

    const applyMonthNavigation = (newYear: number, newMonth: number) => {
        setSelectedYear(newYear);
        setSelectedMonth(newMonth);
        router.get(
            '/action-plans',
            {
                year: newYear,
                month: newMonth,
                ...(isAdmin
                    ? {
                          status: statusFilter,
                          branch_id: branchFilter || undefined,
                          search: searchQuery || undefined,
                      }
                    : {}),
            },
            { preserveState: false },
        );
    };

    const handleAdminFilter = (e?: React.FormEvent) => {
        e?.preventDefault();
        router.get(
            '/action-plans',
            {
                year: selectedYear,
                month: selectedMonth,
                status: statusFilter,
                branch_id: branchFilter || undefined,
                search: searchQuery || undefined,
            },
            { preserveState: true },
        );
    };

    const handleApprove = (targetPlan: PlanSummary) => {
        if (!user?.has_signature) {
            router.visit('/settings/profile#profile');
            return;
        }
        if (!confirm(`${targetPlan.user.name}-এর কর্মপরিকল্পনা অনুমোদন করতে চান?`)) return;
        setActionBusy(true);
        router.post(
            `/action-plans/${targetPlan.id}/approve`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setActionBusy(false),
            },
        );
    };

    const handleRejectSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!rejectModalPlan || !rejectionReason.trim()) return;
        setActionBusy(true);
        router.post(
            `/action-plans/${rejectModalPlan.id}/reject`,
            { rejection_reason: rejectionReason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRejectModalPlan(null);
                    setRejectionReason('');
                },
                onFinish: () => setActionBusy(false),
            },
        );
    };

    const handleDeletePlan = (targetPlan: PlanSummary) => {
        if (targetPlan.status === 'approved') return;
        if (
            !confirm(
                `${targetPlan.user.name}-এর এই অননুমোদিত কর্মপরিকল্পনা ডিলিট করতে চান? ডিলিট করলে কর্মচারীকে পুনরায় সাবমিট করতে হবে।`,
            )
        ) {
            return;
        }
        setActionBusy(true);
        router.delete(`/action-plans/${targetPlan.id}`, {
            preserveScroll: true,
            onFinish: () => setActionBusy(false),
        });
    };

    const handleItemChange = (index: number, field: keyof ActionPlanItemData, value: string) => {
        setItemsState((prev) => {
            const next = [...prev];
            next[index] = { ...next[index], [field]: value };
            return next;
        });
    };

    const handleCopyPrevious = (index: number) => {
        if (index <= 0) return;
        setItemsState((prev) => {
            const prevRow = prev[index - 1];
            const next = [...prev];
            next[index] = {
                ...next[index],
                start_time: prevRow.start_time,
                end_time: prevRow.end_time,
                purpose: prevRow.purpose,
                visit_location: prevRow.visit_location,
            };
            return next;
        });
    };

    const handleSaveOrSubmitPlan = (action: 'draft' | 'submit') => {
        if (!user?.has_signature) {
            router.visit('/settings/profile#profile');
            return;
        }
        if (action === 'submit' && !confirm('আপনি কি মাসিক কর্মপরিকল্পনাটি অনুমোদনের জন্য জমা দিতে চান?')) {
            return;
        }
        setSavingPlan(true);
        router.post(
            '/action-plans',
            {
                year: selectedYear,
                month: selectedMonth,
                action,
                items: itemsState.map((item) => ({
                    plan_date: item.plan_date,
                    start_time: item.start_time ?? '',
                    end_time: item.end_time ?? '',
                    purpose: item.purpose ?? '',
                    visit_location: item.visit_location ?? '',
                })),
            },
            {
                preserveScroll: true,
                onFinish: () => setSavingPlan(false),
            },
        );
    };

    const handleSaveOutcome = (itemId: number, workOutcome: string) => {
        if (!plan) return;
        setSavingOutcomeId(itemId);
        router.post(
            `/action-plans/${plan.id}/outcome`,
            {
                item_id: itemId,
                work_outcome: workOutcome,
            },
            {
                preserveScroll: true,
                onFinish: () => setSavingOutcomeId(null),
            },
        );
    };

    const monthsList = Array.from({ length: 12 }, (_, idx) => ({
        value: idx + 1,
        label: getBanglaMonthName(idx + 1),
    }));

    const yearsList = [year - 1, year, year + 1];

    const todayIso = new Date().toISOString().slice(0, 10);
    const todayItem = plan?.items.find((i) => i.plan_date === todayIso);

    return (
        <>
            <Head title="মাসিক কর্মপরিকল্পনা (Action Plan)" />

            <div className="space-y-5 max-w-7xl mx-auto pb-16">
                {/* Top Header Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print print:hidden">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <FileCheck2 className="size-6 text-primary" />
                            মাসিক কর্মপরিকল্পনা (Action Plan)
                        </h1>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                            {isAdmin
                                ? 'কর্মচারীদের মাসিক কর্মপরিকল্পনা পর্যালোচনা, অনুমোদন ও প্রিন্ট করুন।'
                                : 'মাসের কর্মপরিকল্পনা তৈরি ও জমা দিন এবং অনুমোদনের পর প্রতিদিনের কাজের ফলাফল লিখুন।'}
                        </p>
                    </div>

                    {/* Month / Year Switcher */}
                    <div className="flex items-center gap-2">
                        <select
                            value={selectedMonth}
                            onChange={(e) => applyMonthNavigation(selectedYear, Number(e.target.value))}
                            className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-semibold"
                        >
                            {monthsList.map((m) => (
                                <option key={m.value} value={m.value}>
                                    {m.label}
                                </option>
                            ))}
                        </select>
                        <select
                            value={selectedYear}
                            onChange={(e) => applyMonthNavigation(Number(e.target.value), selectedMonth)}
                            className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-semibold"
                        >
                            {yearsList.map((y) => (
                                <option key={y} value={y}>
                                    {toBanglaDigits(y)}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Signature Missing Alert (Both Admin & Employee) */}
                {!user?.has_signature && (
                    <Card className="border-amber-500/50 bg-amber-500/10 rounded-2xl no-print print:hidden">
                        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start gap-3">
                                <PenTool className="size-5 text-amber-600 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                                        স্বাক্ষর (Signature) আপলোড করা বাধ্যতামূলক
                                    </p>
                                    <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                                        {isAdmin
                                            ? 'কর্মপরিকল্পনা অনুমোদন করার জন্য আপনার প্রোফাইলে স্বাক্ষর আপলোড করতে হবে।'
                                            : 'কর্মপরিকল্পনা তৈরি ও জমা দেওয়ার আগে প্রোফাইলে আপনার স্বাক্ষর আপলোড করুন।'}
                                    </p>
                                </div>
                            </div>
                            <Link href="/settings/profile#profile">
                                <Button size="sm" className="rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shrink-0 cursor-pointer">
                                    <PenTool className="size-3.5 mr-1.5" />
                                    প্রোফাইলে স্বাক্ষর আপলোড করুন
                                </Button>
                            </Link>
                        </CardContent>
                    </Card>
                )}

                {/* ADMIN VIEW */}
                {isAdmin ? (
                    <div className="space-y-4">
                        {/* Stats */}
                        {stats && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <Card className="rounded-2xl">
                                    <CardContent className="p-3.5">
                                        <p className="text-xs text-muted-foreground">অপেক্ষমাণ (Pending)</p>
                                        <p className="text-2xl font-bold text-amber-600 mt-1">{stats.submitted}</p>
                                    </CardContent>
                                </Card>
                                <Card className="rounded-2xl">
                                    <CardContent className="p-3.5">
                                        <p className="text-xs text-muted-foreground">অনুমোদিত (Approved)</p>
                                        <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.approved}</p>
                                    </CardContent>
                                </Card>
                                <Card className="rounded-2xl">
                                    <CardContent className="p-3.5">
                                        <p className="text-xs text-muted-foreground">ফেরত পাঠানো (Rejected)</p>
                                        <p className="text-2xl font-bold text-rose-600 mt-1">{stats.rejected}</p>
                                    </CardContent>
                                </Card>
                                <Card className="rounded-2xl">
                                    <CardContent className="p-3.5">
                                        <p className="text-xs text-muted-foreground">খসড়া (Draft)</p>
                                        <p className="text-2xl font-bold text-slate-600 mt-1">{stats.draft}</p>
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {/* Filters */}
                        <Card className="rounded-2xl">
                            <CardContent className="p-3.5">
                                <form onSubmit={handleAdminFilter} className="flex flex-wrap items-center gap-2.5">
                                    <div className="relative flex-1 min-w-[200px]">
                                        <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                                        <Input
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="কর্মচারীর নাম বা কোড..."
                                            className="pl-9 h-9 rounded-xl text-xs"
                                        />
                                    </div>
                                    <select
                                        value={branchFilter}
                                        onChange={(e) => setBranchFilter(e.target.value)}
                                        className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
                                    >
                                        <option value="">সকল শাখা (All Branches)</option>
                                        {branches.map((b) => (
                                            <option key={b.id} value={b.id}>
                                                {b.name}
                                            </option>
                                        ))}
                                    </select>
                                    <select
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                        className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
                                    >
                                        <option value="all">সকল স্ট্যাটাস</option>
                                        <option value="submitted">অনুমোদনের অপেক্ষায়</option>
                                        <option value="approved">অনুমোদিত</option>
                                        <option value="rejected">সংশোধন প্রয়োজন</option>
                                        <option value="draft">খসড়া</option>
                                    </select>
                                    <Button type="submit" size="sm" className="h-9 rounded-xl text-xs font-semibold cursor-pointer">
                                        ফিল্টার করুন
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>

                        {/* Plans List */}
                        <Card className="rounded-2xl overflow-hidden">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-base font-bold">
                                    {getBanglaMonthName(selectedMonth)}, {toBanglaDigits(selectedYear)} — কর্মচারীদের কর্মপরিকল্পনা
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                {plans.length === 0 ? (
                                    <div className="p-8 text-center text-sm text-muted-foreground">
                                        এই মাসে এখনো কোনো কর্মপরিকল্পনা পাওয়া যায়নি।
                                    </div>
                                ) : (
                                    <div className="divide-y divide-border">
                                        {plans.map((p) => (
                                            <div
                                                key={p.id}
                                                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/30"
                                            >
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="font-bold text-sm text-foreground">
                                                            {p.user.name}
                                                        </span>
                                                        {p.user.employee_code && (
                                                            <span className="text-xs text-muted-foreground font-mono">
                                                                ({p.user.employee_code})
                                                            </span>
                                                        )}
                                                        <StatusBadge status={p.status} />
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">
                                                        {p.user.designation || 'কমিউনিটি হেলথ অফিসার'} •{' '}
                                                        {p.branch?.name || 'N/A'}
                                                    </p>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-2">
                                                    <Link href={`/action-plans/${p.id}`}>
                                                        <Button variant="outline" size="sm" className="h-8 rounded-xl text-xs cursor-pointer">
                                                            <Eye className="size-3.5 mr-1" />
                                                            দেখুন / প্রিন্ট
                                                        </Button>
                                                    </Link>
                                                    {p.status !== 'approved' && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            disabled={actionBusy}
                                                            onClick={() => handleApprove(p)}
                                                            className="h-8 rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                                                        >
                                                            <CheckCircle2 className="size-3.5 mr-1" />
                                                            Approve
                                                        </Button>
                                                    )}
                                                    {p.status === 'submitted' && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="destructive"
                                                            disabled={actionBusy}
                                                            onClick={() => {
                                                                if (!user?.has_signature) {
                                                                    router.visit('/settings/profile#profile');
                                                                    return;
                                                                }
                                                                setRejectModalPlan(p);
                                                                setRejectionReason('');
                                                            }}
                                                            className="h-8 rounded-xl text-xs cursor-pointer"
                                                        >
                                                            <XCircle className="size-3.5 mr-1" />
                                                            Reject
                                                        </Button>
                                                    )}
                                                    {p.status !== 'approved' && (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            disabled={actionBusy}
                                                            onClick={() => handleDeletePlan(p)}
                                                            className="h-8 rounded-xl text-xs text-destructive border-destructive/40 hover:bg-destructive/10 cursor-pointer"
                                                        >
                                                            <Trash2 className="size-3.5 mr-1" />
                                                            Delete
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Reject Modal */}
                        {rejectModalPlan && (
                            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                                <Card className="w-full max-w-md rounded-2xl">
                                    <CardHeader>
                                        <CardTitle className="text-base">
                                            সংশোধনের জন্য ফেরত পাঠান ({rejectModalPlan.user.name})
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <form onSubmit={handleRejectSubmit} className="space-y-3">
                                            <textarea
                                                value={rejectionReason}
                                                onChange={(e) => setRejectionReason(e.target.value)}
                                                required
                                                rows={3}
                                                placeholder="কী সংশোধন করতে হবে তা লিখুন..."
                                                className="w-full rounded-xl border border-input bg-background p-2.5 text-xs"
                                            />
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setRejectModalPlan(null)}
                                                >
                                                    বাতিল
                                                </Button>
                                                <Button
                                                    type="submit"
                                                    size="sm"
                                                    variant="destructive"
                                                    disabled={actionBusy}
                                                >
                                                    ফেরত পাঠান
                                                </Button>
                                            </div>
                                        </form>
                                    </CardContent>
                                </Card>
                            </div>
                        )}
                    </div>
                ) : (
                    /* EMPLOYEE VIEW */
                    <div className="space-y-4">
                        {/* Account Lock Notice when effective, or Upcoming Notice before 01/01/2027 */}
                        {user?.requires_action_plan && !user?.current_action_plan_approved && (
                            user?.action_plan_lock_effective ? (
                                <Card className="border-rose-500/40 bg-rose-500/10 rounded-2xl no-print print:hidden">
                                    <CardContent className="p-4 flex items-start gap-3">
                                        <Lock className="size-5 text-rose-600 shrink-0 mt-0.5" />
                                        <div className="text-xs sm:text-sm text-rose-900 dark:text-rose-200">
                                            <p className="font-bold">আপনার অ্যাকাউন্ট সাময়িকভাবে লক আছে</p>
                                            <p className="mt-0.5 opacity-90">
                                                কাজ শুরু করতে হলে চলতি মাসের ১ মাসের কর্মপরিকল্পনা (Action Plan) পূরণ করে সাবমিট করুন। অ্যাডমিন অনুমোদন (Approve) দিলে অ্যাকাউন্ট আনলক হবে।
                                            </p>
                                        </div>
                                    </CardContent>
                                </Card>
                            ) : (
                                <Card className="border-sky-500/40 bg-sky-500/10 rounded-2xl no-print print:hidden">
                                    <CardContent className="p-4 flex items-start gap-3">
                                        <Calendar className="size-5 text-sky-600 shrink-0 mt-0.5" />
                                        <div className="text-xs sm:text-sm text-sky-900 dark:text-sky-200">
                                            <p className="font-bold">০১/০১/২০২৭ থেকে কর্মপরিকল্পনা বাধ্যতামূলক হবে</p>
                                            <p className="mt-0.5 opacity-90">
                                                আগামী ১ জানুয়ারি ২০২৭ থেকে অনুমোদিত কর্মপরিকল্পনা ছাড়া অ্যাকাউন্ট লক থাকবে। এখন থেকেই জানুয়ারি ২০২৭-এর কর্মপরিকল্পনা প্রস্তুত ও জমা দিতে পারবেন।
                                            </p>
                                        </div>
                                    </CardContent>
                                </Card>
                            )
                        )}

                        {plan ? (
                            <>
                                {/* Status + Action Bar */}
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3.5 no-print print:hidden">
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                        <StatusBadge status={plan.status} />
                                        {plan.status === 'rejected' && plan.rejection_reason && (
                                            <span className="text-xs text-rose-600 font-medium flex items-center gap-1">
                                                <AlertTriangle className="size-3.5" />
                                                কারণ: {plan.rejection_reason}
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {plan.can_edit_plan && (
                                            <>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={savingPlan}
                                                    onClick={() => handleSaveOrSubmitPlan('draft')}
                                                    className="h-9 rounded-xl text-xs font-semibold cursor-pointer"
                                                >
                                                    <Save className="size-3.5 mr-1.5" />
                                                    খসড়া সংরক্ষণ (Save Draft)
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    disabled={savingPlan}
                                                    onClick={() => handleSaveOrSubmitPlan('submit')}
                                                    className="h-9 rounded-xl text-xs font-bold bg-primary text-primary-foreground cursor-pointer"
                                                >
                                                    <Send className="size-3.5 mr-1.5" />
                                                    {savingPlan ? 'জমা হচ্ছে...' : 'অনুমোদনের জন্য জমা দিন (Submit)'}
                                                </Button>
                                            </>
                                        )}
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => window.print()}
                                            className="h-9 rounded-xl text-xs font-semibold cursor-pointer"
                                        >
                                            <Printer className="size-3.5 mr-1.5" />
                                            প্রিন্ট / PDF
                                        </Button>
                                    </div>
                                </div>

                                {errors.items && (
                                    <p className="text-xs font-semibold text-destructive no-print print:hidden">
                                        {errors.items}
                                    </p>
                                )}

                                {/* Quick Today's Outcome Card (when Approved) */}
                                {plan.status === 'approved' && todayItem?.id && (
                                    <Card className="rounded-2xl border-emerald-500/40 bg-emerald-500/5 no-print print:hidden">
                                        <CardContent className="p-4 space-y-2.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                                                    <Calendar className="size-4" />
                                                    আজকের কাজের ফলাফল লিখুন ({todayItem.plan_date})
                                                </div>
                                                {todayItem.purpose && (
                                                    <span className="text-xs text-muted-foreground">
                                                        উদ্দেশ্য: {todayItem.purpose}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex flex-col sm:flex-row gap-2">
                                                <Input
                                                    value={todayOutcomeText}
                                                    onChange={(e) => setTodayOutcomeText(e.target.value)}
                                                    placeholder="আজকের কাজের ফলাফল বিস্তারিত লিখুন..."
                                                    className="h-9 rounded-xl text-xs bg-background"
                                                />
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    disabled={savingOutcomeId === todayItem.id}
                                                    onClick={() => handleSaveOutcome(todayItem.id!, todayOutcomeText)}
                                                    className="h-9 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 cursor-pointer"
                                                >
                                                    <Save className="size-3.5 mr-1.5" />
                                                    {savingOutcomeId === todayItem.id ? 'সংরক্ষণ হচ্ছে...' : 'ফলাফল জমা দিন'}
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                )}

                                {/* Exact Mousumi Sheet */}
                                <ActionPlanSheet
                                    plan={plan}
                                    editablePlan={plan.can_edit_plan}
                                    editableOutcome={plan.status === 'approved'}
                                    itemsState={itemsState}
                                    onItemChange={handleItemChange}
                                    onCopyPrevious={handleCopyPrevious}
                                    onSaveOutcome={handleSaveOutcome}
                                    savingOutcomeId={savingOutcomeId}
                                />
                            </>
                        ) : (
                            <Card className="rounded-2xl">
                                <CardContent className="p-8 text-center space-y-3">
                                    <PenTool className="size-10 text-amber-500 mx-auto" />
                                    <p className="text-sm font-bold">
                                        কর্মপরিকল্পনা তৈরি করতে প্রথমে আপনার স্বাক্ষর আপলোড করুন
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        স্বাক্ষর ছাড়া কর্মপরিকল্পনা তৈরি বা জমা দেওয়া সম্ভব নয়।
                                    </p>
                                    <Link href="/settings/profile#profile">
                                        <Button size="sm" className="rounded-xl text-xs font-bold cursor-pointer">
                                            প্রোফাইলে যান
                                        </Button>
                                    </Link>
                                </CardContent>
                            </Card>
                        )}

                        {/* History Quick Links */}
                        {historyPlans.length > 0 && (
                            <Card className="rounded-2xl no-print print:hidden">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-bold">পূর্ববর্তী ও বর্তমান কর্মপরিকল্পনাসমূহ</CardTitle>
                                </CardHeader>
                                <CardContent className="flex flex-wrap gap-2">
                                    {historyPlans.map((hp) => (
                                        <Button
                                            key={hp.id}
                                            type="button"
                                            variant={hp.year === selectedYear && hp.month === selectedMonth ? 'default' : 'outline'}
                                            size="sm"
                                            onClick={() => applyMonthNavigation(hp.year, hp.month)}
                                            className="h-8 rounded-xl text-xs cursor-pointer"
                                        >
                                            {getBanglaMonthName(hp.month)} {toBanglaDigits(hp.year)}
                                        </Button>
                                    ))}
                                </CardContent>
                            </Card>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}
