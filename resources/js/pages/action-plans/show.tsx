import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Printer, Trash2, XCircle } from 'lucide-react';
import React, { useState } from 'react';
import ActionPlanSheet, { type ActionPlanData } from '@/components/action-plan-sheet';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Auth } from '@/types';

type Props = {
    plan: ActionPlanData;
    isAdmin: boolean;
};

export default function ActionPlanShow({ plan, isAdmin }: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const user = auth?.user;
    const [busy, setBusy] = useState(false);
    const [savingOutcomeId, setSavingOutcomeId] = useState<number | null>(null);
    const [rejectOpen, setRejectOpen] = useState(false);
    const [reason, setReason] = useState('');

    const isOwner = user?.id === plan.user.id;

    const handleApprove = () => {
        if (!user?.has_signature) {
            router.visit('/settings/profile#profile');
            return;
        }
        if (!confirm(`${plan.user.name}-এর কর্মপরিকল্পনা অনুমোদন করতে চান?`)) return;
        setBusy(true);
        router.post(`/action-plans/${plan.id}/approve`, {}, { onFinish: () => setBusy(false) });
    };

    const handleReject = (e: React.FormEvent) => {
        e.preventDefault();
        if (!reason.trim()) return;
        setBusy(true);
        router.post(
            `/action-plans/${plan.id}/reject`,
            { rejection_reason: reason },
            {
                onSuccess: () => setRejectOpen(false),
                onFinish: () => setBusy(false),
            },
        );
    };

    const handleDelete = () => {
        if (plan.status === 'approved') return;
        if (
            !confirm(
                `${plan.user.name}-এর এই অননুমোদিত কর্মপরিকল্পনা ডিলিট করতে চান? ডিলিট করলে কর্মচারীকে পুনরায় সাবমিট করতে হবে।`,
            )
        ) {
            return;
        }
        setBusy(true);
        router.delete(`/action-plans/${plan.id}`, {
            onFinish: () => setBusy(false),
        });
    };

    const handleSaveOutcome = (itemId: number, workOutcome: string) => {
        setSavingOutcomeId(itemId);
        router.post(
            `/action-plans/${plan.id}/outcome`,
            { item_id: itemId, work_outcome: workOutcome },
            {
                preserveScroll: true,
                onFinish: () => setSavingOutcomeId(null),
            },
        );
    };

    return (
        <>
            <Head title={`কর্মপরিকল্পনা - ${plan.user.name}`} />

            <div className="space-y-4 max-w-6xl mx-auto pb-12">
                <div className="flex flex-wrap items-center justify-between gap-2 no-print print:hidden">
                    <Link href={`/action-plans?year=${plan.year}&month=${plan.month}`}>
                        <Button variant="outline" size="sm" className="rounded-xl text-xs cursor-pointer">
                            <ArrowLeft className="size-3.5 mr-1.5" />
                            ফিরে যান
                        </Button>
                    </Link>

                    <div className="flex items-center gap-2">
                        {isAdmin && plan.status !== 'approved' && (
                            <Button
                                type="button"
                                size="sm"
                                disabled={busy}
                                onClick={handleApprove}
                                className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                            >
                                <CheckCircle2 className="size-3.5 mr-1.5" />
                                Approve
                            </Button>
                        )}
                        {isAdmin && plan.status === 'submitted' && (
                            <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                disabled={busy}
                                onClick={() => {
                                    if (!user?.has_signature) {
                                        router.visit('/settings/profile#profile');
                                        return;
                                    }
                                    setRejectOpen(true);
                                }}
                                className="rounded-xl text-xs cursor-pointer"
                            >
                                <XCircle className="size-3.5 mr-1.5" />
                                Reject
                            </Button>
                        )}
                        {isAdmin && plan.status !== 'approved' && (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={handleDelete}
                                className="rounded-xl text-xs text-destructive border-destructive/40 hover:bg-destructive/10 cursor-pointer"
                            >
                                <Trash2 className="size-3.5 mr-1.5" />
                                Delete
                            </Button>
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => window.print()}
                            className="rounded-xl text-xs cursor-pointer"
                        >
                            <Printer className="size-3.5 mr-1.5" />
                            প্রিন্ট / PDF
                        </Button>
                    </div>
                </div>

                <ActionPlanSheet
                    plan={plan}
                    editablePlan={false}
                    editableOutcome={isOwner && plan.status === 'approved'}
                    onSaveOutcome={handleSaveOutcome}
                    savingOutcomeId={savingOutcomeId}
                />

                {rejectOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 no-print print:hidden">
                        <Card className="w-full max-w-md rounded-2xl">
                            <CardHeader>
                                <CardTitle className="text-base">সংশোধনের জন্য ফেরত পাঠান</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleReject} className="space-y-3">
                                    <textarea
                                        value={reason}
                                        onChange={(e) => setReason(e.target.value)}
                                        required
                                        rows={3}
                                        placeholder="কী সংশোধন করতে হবে তা লিখুন..."
                                        className="w-full rounded-xl border border-input bg-background p-2.5 text-xs"
                                    />
                                    <div className="flex justify-end gap-2">
                                        <Button type="button" variant="outline" size="sm" onClick={() => setRejectOpen(false)}>
                                            বাতিল
                                        </Button>
                                        <Button type="submit" size="sm" variant="destructive" disabled={busy}>
                                            ফেরত পাঠান
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>
        </>
    );
}
