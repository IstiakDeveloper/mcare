import { Check, Copy, Save } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    formatBanglaDate,
    getBanglaMonthName,
    getBanglaWeekday,
    getMonthRangeBangla,
    toBanglaDigits,
} from '@/lib/bangla';

export type ActionPlanItemData = {
    id?: number;
    plan_date: string;
    start_time: string | null;
    end_time: string | null;
    purpose: string | null;
    visit_location: string | null;
    work_outcome: string | null;
    outcome_submitted_at?: string | null;
};

export type ActionPlanData = {
    id: number;
    year: number;
    month: number;
    status: 'draft' | 'submitted' | 'approved' | 'rejected';
    submitted_at?: string | null;
    approved_at?: string | null;
    rejection_reason?: string | null;
    can_edit_plan: boolean;
    user: {
        id: number;
        name: string;
        designation?: string | null;
        employee_code?: string | null;
        signature_url?: string | null;
    };
    branch?: {
        id: number;
        name: string;
    } | null;
    approver?: {
        id: number;
        name: string;
        signature_url?: string | null;
    } | null;
    items: ActionPlanItemData[];
};

type Props = {
    plan: ActionPlanData;
    editablePlan?: boolean;
    editableOutcome?: boolean;
    itemsState?: ActionPlanItemData[];
    onItemChange?: (index: number, field: keyof ActionPlanItemData, value: string) => void;
    onCopyPrevious?: (index: number) => void;
    onSaveOutcome?: (itemId: number, workOutcome: string) => void;
    savingOutcomeId?: number | null;
};

function isHolidayOrLeave(purpose: string | null | undefined): boolean {
    if (! purpose) return false;
    return /ছুটি|holiday|leave/i.test(purpose);
}

function MousumiEmblem() {
    return (
        <img
            src="/logo.png"
            alt="মৌসুমী"
            className="w-16 h-16 object-contain shrink-0"
        />
    );
}

export default function ActionPlanSheet({
    plan,
    editablePlan = false,
    editableOutcome = false,
    itemsState,
    onItemChange,
    onCopyPrevious,
    onSaveOutcome,
    savingOutcomeId = null,
}: Props) {
    const items = itemsState ?? plan.items;
    const range = getMonthRangeBangla(plan.year, plan.month);
    const banglaMonth = getBanglaMonthName(plan.month);
    const banglaYear = toBanglaDigits(plan.year);

    const [outcomeDrafts, setOutcomeDrafts] = useState<Record<number, string>>(() => {
        const init: Record<number, string> = {};
        for (const item of plan.items) {
            if (item.id) {
                init[item.id] = item.work_outcome ?? '';
            }
        }
        return init;
    });

    const handleMarkLeave = (idx: number) => {
        onItemChange?.(idx, 'start_time', '');
        onItemChange?.(idx, 'end_time', '');
        onItemChange?.(idx, 'visit_location', '');
        onItemChange?.(idx, 'purpose', 'ছুটি (Leave)');
    };

    return (
        <div className="bg-white text-slate-950 rounded-xl border border-slate-300 shadow-sm p-3 sm:p-6 print:border-0 print:shadow-none print:p-0 print:rounded-none">
            {/* Header matching attached Mousumi format */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-2 sm:gap-4 mb-3 print:flex-row print:items-start print:gap-4">
                <MousumiEmblem />
                <div className="flex-1 text-center leading-snug sm:pr-16 print:pr-16">
                    <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-950">মৌসুমী</h2>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800">উকিলপাড়া, নওগাঁ</p>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800">প্রতিরোধমূলক স্বাস্থ্যকার্যক্রম</p>
                    <p className="text-xs sm:text-sm font-bold text-slate-950 mt-0.5">
                        মাসিক কর্মপরিকল্পনা ({range.start} - {range.end})
                    </p>
                </div>
            </div>

            {/* Metadata row */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-1 sm:gap-2 text-xs sm:text-sm font-semibold text-slate-900 mb-3 px-0.5 print:flex-row print:mb-2">
                <div>প্রণয়নে : {plan.user.name}</div>
                <div>পদবি : {plan.user.designation || 'কমিউনিটি হেলথ অফিসার'}</div>
                <div>
                    মাস: {banglaMonth}, {banglaYear}
                </div>
            </div>

            {/* Mobile Card View (hidden on md+ and print) */}
            <div className="space-y-3 md:hidden print:hidden">
                {items.map((item, idx) => {
                    const itemId = item.id;
                    const draftOutcome =
                        itemId !== undefined ? (outcomeDrafts[itemId] ?? item.work_outcome ?? '') : '';

                    const isLeaveRow = isHolidayOrLeave(item.purpose);

                    return (
                        <div
                            key={item.plan_date}
                            className={`rounded-xl border p-3 space-y-2.5 ${
                                isLeaveRow
                                    ? 'border-rose-300 bg-rose-50/70'
                                    : 'border-slate-300 bg-slate-50/60'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-950">
                                        {formatBanglaDate(item.plan_date)}
                                    </span>
                                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-800">
                                        {getBanglaWeekday(item.plan_date)}
                                    </span>
                                </div>
                                {editablePlan && (
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => handleMarkLeave(idx)}
                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 hover:text-rose-900 px-2 py-1 rounded-lg border border-rose-300 bg-white cursor-pointer"
                                        >
                                            ছুটি
                                        </button>
                                        {idx > 0 && onCopyPrevious && (
                                            <button
                                                type="button"
                                                onClick={() => onCopyPrevious(idx)}
                                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-950 px-2 py-1 rounded-lg border border-slate-300 bg-white cursor-pointer"
                                            >
                                                <Copy className="size-3" />
                                                কপি
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                    <label className="block text-[11px] font-semibold text-slate-600">
                                        সময় (শুরু)
                                    </label>
                                    {editablePlan ? (
                                        <Input
                                            type="text"
                                            value={item.start_time ?? ''}
                                            onChange={(e) => onItemChange?.(idx, 'start_time', e.target.value)}
                                            placeholder="৯:০০"
                                            className="h-9 text-xs px-2.5 border-slate-300 bg-white text-slate-950"
                                        />
                                    ) : (
                                        <p className="text-xs font-medium text-slate-900 min-h-5">
                                            {item.start_time || '—'}
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-1">
                                    <label className="block text-[11px] font-semibold text-slate-600">
                                        সময় (শেষ)
                                    </label>
                                    {editablePlan ? (
                                        <Input
                                            type="text"
                                            value={item.end_time ?? ''}
                                            onChange={(e) => onItemChange?.(idx, 'end_time', e.target.value)}
                                            placeholder="৫:০০"
                                            className="h-9 text-xs px-2.5 border-slate-300 bg-white text-slate-950"
                                        />
                                    ) : (
                                        <p className="text-xs font-medium text-slate-900 min-h-5">
                                            {item.end_time || '—'}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="block text-[11px] font-semibold text-slate-600">
                                    উদ্দেশ্য
                                </label>
                                {editablePlan ? (
                                    <Input
                                        type="text"
                                        value={item.purpose ?? ''}
                                        onChange={(e) => onItemChange?.(idx, 'purpose', e.target.value)}
                                        placeholder="উদ্দেশ্য লিখুন"
                                        className="h-9 text-xs px-2.5 border-slate-300 bg-white text-slate-950"
                                    />
                                ) : (
                                    <p className="text-xs text-slate-900 whitespace-pre-wrap">
                                        {item.purpose || '—'}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1">
                                <label className="block text-[11px] font-semibold text-slate-600">
                                    পরিদর্শনের স্থান
                                </label>
                                {editablePlan ? (
                                    <Input
                                        type="text"
                                        value={item.visit_location ?? ''}
                                        onChange={(e) => onItemChange?.(idx, 'visit_location', e.target.value)}
                                        placeholder="পরিদর্শনের স্থান"
                                        className="h-9 text-xs px-2.5 border-slate-300 bg-white text-slate-950"
                                    />
                                ) : (
                                    <p className="text-xs text-slate-900 whitespace-pre-wrap">
                                        {item.visit_location || '—'}
                                    </p>
                                )}
                            </div>

                            {(editableOutcome || item.work_outcome) && (
                                <div className="space-y-1 pt-1 border-t border-slate-200">
                                    <label className="block text-[11px] font-semibold text-slate-600">
                                        কাজের ফলাফল
                                    </label>
                                    {editableOutcome && itemId !== undefined ? (
                                        <div className="flex items-center gap-1.5">
                                            <Input
                                                type="text"
                                                value={draftOutcome}
                                                onChange={(e) =>
                                                    setOutcomeDrafts((prev) => ({
                                                        ...prev,
                                                        [itemId]: e.target.value,
                                                    }))
                                                }
                                                placeholder="আজকের কাজের ফলাফল..."
                                                className="h-9 text-xs px-2.5 border-slate-300 bg-white text-slate-950"
                                            />
                                            <Button
                                                type="button"
                                                size="sm"
                                                disabled={savingOutcomeId === itemId}
                                                onClick={() => onSaveOutcome?.(itemId, draftOutcome)}
                                                className="h-9 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 cursor-pointer"
                                            >
                                                {savingOutcomeId === itemId ? (
                                                    '...'
                                                ) : item.work_outcome === draftOutcome && draftOutcome !== '' ? (
                                                    <Check className="size-4" />
                                                ) : (
                                                    <Save className="size-4" />
                                                )}
                                            </Button>
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-900 whitespace-pre-wrap">
                                            {item.work_outcome ?? ''}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Desktop & Print Table View */}
            <div className="hidden md:block print:block overflow-x-auto print:overflow-visible">
                <table className="w-full border-collapse border border-slate-900 text-[11px] sm:text-xs">
                    <thead>
                        <tr className="bg-slate-50 print:bg-white">
                            <th
                                rowSpan={2}
                                className="border border-slate-900 px-2 py-1.5 text-center font-bold w-24"
                            >
                                তারিখ
                            </th>
                            <th
                                rowSpan={2}
                                className="border border-slate-900 px-2 py-1.5 text-center font-bold w-24"
                            >
                                বারের নাম
                            </th>
                            <th
                                colSpan={2}
                                className="border border-slate-900 px-2 py-1 text-center font-bold"
                            >
                                সময়
                            </th>
                            <th
                                rowSpan={2}
                                className="border border-slate-900 px-2 py-1.5 text-center font-bold min-w-[160px]"
                            >
                                উদ্দেশ্য
                            </th>
                            <th
                                rowSpan={2}
                                className="border border-slate-900 px-2 py-1.5 text-center font-bold min-w-[130px]"
                            >
                                পরিদর্শনের স্থান
                            </th>
                            <th
                                rowSpan={2}
                                className="border border-slate-900 px-2 py-1.5 text-center font-bold min-w-[190px]"
                            >
                                কাজের ফলাফল
                            </th>
                        </tr>
                        <tr className="bg-slate-50 print:bg-white">
                            <th className="border border-slate-900 px-2 py-1 text-center font-bold w-20">
                                শুরু
                            </th>
                            <th className="border border-slate-900 px-2 py-1 text-center font-bold w-20">
                                শেষ
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, idx) => {
                            const itemId = item.id;
                            const draftOutcome = itemId !== undefined ? (outcomeDrafts[itemId] ?? item.work_outcome ?? '') : '';

                            const isLeaveRow = isHolidayOrLeave(item.purpose);

                            return (
                                <tr
                                    key={item.plan_date}
                                    className={`align-middle print:hover:bg-white ${
                                        isLeaveRow
                                            ? 'bg-rose-50/70 hover:bg-rose-50 print:bg-white'
                                            : 'hover:bg-slate-50/70'
                                    }`}
                                >
                                    <td className="border border-slate-900 px-2 py-1.5 text-center font-medium whitespace-nowrap">
                                        {formatBanglaDate(item.plan_date)}
                                    </td>
                                    <td className="border border-slate-900 px-2 py-1.5 text-center whitespace-nowrap">
                                        {getBanglaWeekday(item.plan_date)}
                                    </td>
                                    <td className="border border-slate-900 px-1 py-1 text-center">
                                        {editablePlan ? (
                                            <Input
                                                type="text"
                                                value={item.start_time ?? ''}
                                                onChange={(e) => onItemChange?.(idx, 'start_time', e.target.value)}
                                                placeholder="৯:০০"
                                                className="h-7 text-xs px-1.5 text-center border-slate-300 bg-white text-slate-950"
                                            />
                                        ) : (
                                            <span>{item.start_time || ''}</span>
                                        )}
                                    </td>
                                    <td className="border border-slate-900 px-1 py-1 text-center">
                                        {editablePlan ? (
                                            <Input
                                                type="text"
                                                value={item.end_time ?? ''}
                                                onChange={(e) => onItemChange?.(idx, 'end_time', e.target.value)}
                                                placeholder="৫:০০"
                                                className="h-7 text-xs px-1.5 text-center border-slate-300 bg-white text-slate-950"
                                            />
                                        ) : (
                                            <span>{item.end_time || ''}</span>
                                        )}
                                    </td>
                                    <td className="border border-slate-900 px-1.5 py-1">
                                        {editablePlan ? (
                                            <div className="flex items-center gap-1">
                                                <Input
                                                    type="text"
                                                    value={item.purpose ?? ''}
                                                    onChange={(e) => onItemChange?.(idx, 'purpose', e.target.value)}
                                                    placeholder="উদ্দেশ্য লিখুন"
                                                    className="h-7 text-xs px-2 border-slate-300 bg-white text-slate-950"
                                                />
                                                <button
                                                    type="button"
                                                    title="ছুটি (Leave) হিসেবে চিহ্নিত করুন"
                                                    onClick={() => handleMarkLeave(idx)}
                                                    className="px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 border border-rose-300 rounded bg-white hover:bg-rose-50 shrink-0 no-print cursor-pointer"
                                                >
                                                    ছুটি
                                                </button>
                                                {idx > 0 && onCopyPrevious && (
                                                    <button
                                                        type="button"
                                                        title="আগের দিনের তথ্য কপি করুন"
                                                        onClick={() => onCopyPrevious(idx)}
                                                        className="p-1 text-slate-400 hover:text-slate-700 shrink-0 no-print cursor-pointer"
                                                    >
                                                        <Copy className="size-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="whitespace-pre-wrap">{item.purpose || ''}</span>
                                        )}
                                    </td>
                                    <td className="border border-slate-900 px-1.5 py-1">
                                        {editablePlan ? (
                                            <Input
                                                type="text"
                                                value={item.visit_location ?? ''}
                                                onChange={(e) => onItemChange?.(idx, 'visit_location', e.target.value)}
                                                placeholder="পরিদর্শনের স্থান"
                                                className="h-7 text-xs px-2 border-slate-300 bg-white text-slate-950"
                                            />
                                        ) : (
                                            <span className="whitespace-pre-wrap">{item.visit_location || ''}</span>
                                        )}
                                    </td>
                                    <td className="border border-slate-900 px-1.5 py-1">
                                        {editableOutcome && itemId !== undefined ? (
                                            <>
                                                <div className="flex items-center gap-1 no-print print:hidden">
                                                    <Input
                                                        type="text"
                                                        value={draftOutcome}
                                                        onChange={(e) =>
                                                            setOutcomeDrafts((prev) => ({
                                                                ...prev,
                                                                [itemId]: e.target.value,
                                                            }))
                                                        }
                                                        placeholder="আজকের কাজের ফলাফল..."
                                                        className="h-7 text-xs px-2 border-slate-300 bg-white text-slate-950"
                                                    />
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        disabled={savingOutcomeId === itemId}
                                                        onClick={() => onSaveOutcome?.(itemId, draftOutcome)}
                                                        className="h-7 px-2 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 cursor-pointer"
                                                    >
                                                        {savingOutcomeId === itemId ? (
                                                            '...'
                                                        ) : item.work_outcome === draftOutcome && draftOutcome !== '' ? (
                                                            <Check className="size-3.5" />
                                                        ) : (
                                                            <Save className="size-3.5" />
                                                        )}
                                                    </Button>
                                                </div>
                                                {/* In print mode, only show saved outcome; blank if not submitted */}
                                                <span className="hidden print:inline whitespace-pre-wrap">
                                                    {item.work_outcome ?? ''}
                                                </span>
                                            </>
                                        ) : (
                                            /* Strictly blank if work_outcome is null/empty */
                                            <span className="whitespace-pre-wrap">{item.work_outcome ?? ''}</span>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Footer Motto & Signatures */}
            <div className="mt-4 text-center text-xs sm:text-sm font-bold text-slate-900">
                সুস্বাস্থ্যই সকল সুখের মূল। চিকিৎসকের পরামর্শ নিন, সুস্থ থাকুন, সানন্দে কাজ করুন।
            </div>

            <div className="mt-8 flex items-end justify-between gap-8 px-2 sm:px-6 text-xs sm:text-sm font-semibold text-slate-900">
                <div className="flex flex-col items-center">
                    <div className="h-12 flex items-end justify-center mb-1">
                        {plan.user.signature_url ? (
                            <img
                                src={plan.user.signature_url}
                                alt="প্রস্তুতকারীর স্বাক্ষর"
                                className="max-h-12 max-w-[160px] object-contain"
                            />
                        ) : null}
                    </div>
                    <div className="border-t border-slate-800 pt-1 px-4 text-center">
                        প্রস্তুতকারীর স্বাক্ষর
                    </div>
                </div>

                <div className="flex flex-col items-center">
                    <div className="h-12 flex items-end justify-center mb-1">
                        {plan.status === 'approved' && plan.approver?.signature_url ? (
                            <img
                                src={plan.approver.signature_url}
                                alt="অনুমোদনকারীর স্বাক্ষর"
                                className="max-h-12 max-w-[160px] object-contain"
                            />
                        ) : null}
                    </div>
                    <div className="border-t border-slate-800 pt-1 px-4 text-center">
                        অনুমোদনকারীর স্বাক্ষর
                    </div>
                </div>
            </div>
        </div>
    );
}
