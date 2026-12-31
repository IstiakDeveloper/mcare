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

function MousumiEmblem() {
    return (
        <div className="flex flex-col items-center justify-center border border-slate-800 rounded-md px-2 py-1.5 w-16 h-16 bg-white shrink-0">
            <svg viewBox="0 0 64 64" className="w-9 h-9 text-slate-900" fill="none" stroke="currentColor" strokeWidth="2.5">
                <ellipse cx="32" cy="27" rx="18" ry="18" />
                <path d="M32 13 C25 22, 25 32, 32 41 C39 32, 39 22, 32 13 Z" fill="currentColor" opacity="0.15" />
                <path d="M32 14 C27 22, 27 32, 32 40 C37 32, 37 22, 32 14 Z" />
                <path d="M22 24 C20 30, 23 37, 29 40" />
                <path d="M42 24 C44 30, 41 37, 35 40" />
            </svg>
            <span className="text-[10px] font-bold leading-none text-slate-900 mt-0.5">মৌসুমী</span>
        </div>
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

    return (
        <div className="bg-white text-slate-950 rounded-xl border border-slate-300 shadow-sm p-4 sm:p-6 print:border-0 print:shadow-none print:p-0 print:rounded-none">
            {/* Header matching attached Mousumi format */}
            <div className="flex items-start justify-between gap-4 mb-3">
                <MousumiEmblem />
                <div className="flex-1 text-center leading-snug pr-16 print:pr-16">
                    <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-950">মৌসুমী</h2>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800">উকিলপাড়া, নওগাঁ</p>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800">প্রতিরোধমূলক স্বাস্থ্যকার্যক্রম</p>
                    <p className="text-xs sm:text-sm font-bold text-slate-950 mt-0.5">
                        মাসিক কর্মপরিকল্পনা ({range.start} - {range.end})
                    </p>
                </div>
            </div>

            {/* Metadata row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-slate-900 mb-2 px-0.5">
                <div>প্রণয়নে : {plan.user.name}</div>
                <div>পদবি : {plan.user.designation || 'কমিউনিটি হেলথ অফিসার'}</div>
                <div>
                    মাস: {banglaMonth}, {banglaYear}
                </div>
            </div>

            {/* Main Table */}
            <div className="overflow-x-auto print:overflow-visible">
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

                            return (
                                <tr key={item.plan_date} className="align-middle hover:bg-slate-50/70 print:hover:bg-white">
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
