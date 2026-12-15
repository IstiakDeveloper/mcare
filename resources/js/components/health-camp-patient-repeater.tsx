import { Edit2, Plus, Trash2, UserPlus, Users } from 'lucide-react';
import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { HealthCampPatient } from '@/types/mcare';

export const RELATION_OPTIONS = [
    'সদস্য নিজে',
    'স্বামী',
    'স্ত্রী',
    'ছেলে',
    'মেয়ে',
    'বাবা',
    'মা',
    'শ্বশুর শাশুড়ি',
    'ছেলের বউ',
    'মেয়ের জামাই',
    'নাতি',
    'নাতনী',
    'অন্যান্য',
];

const emptyPatient: HealthCampPatient = {
    patient_name: '',
    age: '',
    age_unit: 'বছর',
    gender: 'নারী',
    mobile: '',
    is_member: 'হ্যাঁ',
    samity_name_code: '',
    member_no: '',
    relation: 'সদস্য নিজে',
    is_disabled: 'না',
    health_problem: '',
    health_card_updated: 'না',
    fee_amount: '0',
    fee_waiver_reason: '',
};

type Props = {
    patients: HealthCampPatient[];
    onChange: (patients: HealthCampPatient[]) => void;
    disabled?: boolean;
};

export function HealthCampPatientRepeater({
    patients = [],
    onChange,
    disabled = false,
}: Props) {
    const [current, setCurrent] = useState<HealthCampPatient>({ ...emptyPatient });
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const handleAddOrUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);

        if (!current.patient_name.trim()) {
            setErrorMsg('অনুগ্রহ করে সেবাগ্রহীতার নাম লিখুন।');
            return;
        }

        if (!current.age.trim()) {
            setErrorMsg('অনুগ্রহ করে বয়স লিখুন।');
            return;
        }

        if (!current.health_problem.trim()) {
            setErrorMsg('অনুগ্রহ করে প্রধান স্বাস্থ্যসমস্যা লিখুন।');
            return;
        }

        if (current.is_member === 'হ্যাঁ' && !current.samity_name_code.trim()) {
            setErrorMsg('সংস্থার সদস্য হলে সমিতির নাম ও কোড লিখুন।');
            return;
        }

        const entry: HealthCampPatient = {
            ...current,
            id: current.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            samity_name_code: current.is_member === 'হ্যাঁ' ? current.samity_name_code : '',
            member_no: current.is_member === 'হ্যাঁ' ? current.member_no : '',
            relation: current.is_member === 'হ্যাঁ' ? current.relation : '',
        };

        if (editingIndex !== null) {
            const next = [...patients];
            next[editingIndex] = entry;
            onChange(next);
            setEditingIndex(null);
        } else {
            onChange([...patients, entry]);
        }

        setCurrent({ ...emptyPatient });
    };

    const handleEdit = (idx: number) => {
        setCurrent({ ...emptyPatient, ...patients[idx] });
        setEditingIndex(idx);
        setErrorMsg(null);
    };

    const handleRemove = (idx: number) => {
        const next = patients.filter((_, i) => i !== idx);
        onChange(next);
        if (editingIndex === idx) {
            setEditingIndex(null);
            setCurrent({ ...emptyPatient });
        }
    };

    const totalFee = patients.reduce(
        (sum, p) => sum + (Number(p.fee_amount) || 0),
        0,
    );

    return (
        <div className="space-y-5">
            {/* Add / Edit Beneficiary Form */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 md:p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-amber-500/20 pb-2.5">
                    <div className="flex items-center gap-2">
                        <UserPlus className="size-4 text-amber-600 dark:text-amber-400" />
                        <h3 className="text-sm font-bold text-foreground">
                            {editingIndex !== null
                                ? `সেবাগ্রহীতা #${editingIndex + 1} সম্পাদনা করুন`
                                : 'নতুন সেবাগ্রহীতা যোগ করুন (ছক-১)'}
                        </h3>
                    </div>
                    <Badge variant="secondary" className="text-[11px] bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        ক্রম নং: {editingIndex !== null ? editingIndex + 1 : patients.length + 1}
                    </Badge>
                </div>

                {errorMsg && (
                    <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                        {errorMsg}
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {/* 2. সেবাগ্রহীতার নাম */}
                    <div className="grid gap-1">
                        <Label className="text-xs font-semibold">
                            সেবাগ্রহীতার নাম <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            value={current.patient_name}
                            onChange={(e) => setCurrent({ ...current, patient_name: e.target.value })}
                            placeholder="পূর্ণ নাম লিখুন"
                            className="h-9 text-xs rounded-xl bg-background"
                            disabled={disabled}
                        />
                    </div>

                    {/* 3. বয়স (মাস/বছর) */}
                    <div className="grid gap-1">
                        <Label className="text-xs font-semibold">
                            বয়স (মাস/বছর) <span className="text-destructive">*</span>
                        </Label>
                        <div className="flex gap-1.5">
                            <Input
                                type="number"
                                min="0"
                                value={current.age}
                                onChange={(e) => setCurrent({ ...current, age: e.target.value })}
                                placeholder="বয়স"
                                className="h-9 text-xs rounded-xl bg-background flex-1"
                                disabled={disabled}
                            />
                            <select
                                value={current.age_unit}
                                onChange={(e) => setCurrent({ ...current, age_unit: e.target.value as 'বছর' | 'মাস' })}
                                className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
                                disabled={disabled}
                            >
                                <option value="বছর">বছর</option>
                                <option value="মাস">মাস</option>
                            </select>
                        </div>
                    </div>

                    {/* 4. লিঙ্গ */}
                    <div className="grid gap-1">
                        <Label className="text-xs font-semibold">লিঙ্গ</Label>
                        <select
                            value={current.gender}
                            onChange={(e) => setCurrent({ ...current, gender: e.target.value as HealthCampPatient['gender'] })}
                            className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
                            disabled={disabled}
                        >
                            <option value="নারী">নারী</option>
                            <option value="পুরুষ">পুরুষ</option>
                            <option value="অন্যান্য">অন্যান্য</option>
                        </select>
                    </div>

                    {/* 5. মোবাইল নম্বর */}
                    <div className="grid gap-1">
                        <Label className="text-xs font-semibold">মোবাইল নম্বর</Label>
                        <Input
                            value={current.mobile}
                            onChange={(e) => setCurrent({ ...current, mobile: e.target.value })}
                            placeholder="01XXXXXXXXX"
                            className="h-9 text-xs rounded-xl bg-background"
                            disabled={disabled}
                        />
                    </div>

                    {/* 6. সংস্থার সদস্য (হ্যাঁ / না) */}
                    <div className="grid gap-1">
                        <Label className="text-xs font-semibold">সংস্থার সদস্য (হ্যাঁ / না)</Label>
                        <select
                            value={current.is_member}
                            onChange={(e) => setCurrent({ ...current, is_member: e.target.value as 'হ্যাঁ' | 'না' })}
                            className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
                            disabled={disabled}
                        >
                            <option value="হ্যাঁ">হ্যাঁ</option>
                            <option value="না">না</option>
                        </select>
                    </div>

                    {/* 7, 8, 9 conditional fields when is_member === 'হ্যাঁ' */}
                    {current.is_member === 'হ্যাঁ' && (
                        <>
                            <div className="grid gap-1">
                                <Label className="text-xs font-semibold">
                                    সমিতির নাম ও কোড <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    value={current.samity_name_code}
                                    onChange={(e) => setCurrent({ ...current, samity_name_code: e.target.value })}
                                    placeholder="যেমন: শাপলা (১০২)"
                                    className="h-9 text-xs rounded-xl bg-background"
                                    disabled={disabled}
                                />
                            </div>

                            <div className="grid gap-1">
                                <Label className="text-xs font-semibold">সদস্য নম্বর</Label>
                                <Input
                                    value={current.member_no}
                                    onChange={(e) => setCurrent({ ...current, member_no: e.target.value })}
                                    placeholder="সদস্য নম্বর"
                                    className="h-9 text-xs rounded-xl bg-background"
                                    disabled={disabled}
                                />
                            </div>

                            <div className="grid gap-1">
                                <Label className="text-xs font-semibold">সমিতির সদস্যের সাথে সম্পর্ক</Label>
                                <select
                                    value={current.relation}
                                    onChange={(e) => setCurrent({ ...current, relation: e.target.value })}
                                    className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
                                    disabled={disabled}
                                >
                                    {RELATION_OPTIONS.map((rel) => (
                                        <option key={rel} value={rel}>
                                            {rel}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </>
                    )}

                    {/* 10. প্রতিবন্ধি ব্যক্তি (হ্যাঁ/না) */}
                    <div className="grid gap-1">
                        <Label className="text-xs font-semibold">প্রতিবন্ধি ব্যক্তি (হ্যাঁ/না)</Label>
                        <select
                            value={current.is_disabled}
                            onChange={(e) => setCurrent({ ...current, is_disabled: e.target.value as 'হ্যাঁ' | 'না' })}
                            className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
                            disabled={disabled}
                        >
                            <option value="না">না</option>
                            <option value="হ্যাঁ">হ্যাঁ</option>
                        </select>
                    </div>

                    {/* 11. প্রধান স্বাস্থ্যসমস্যা */}
                    <div className="grid gap-1 sm:col-span-2 lg:col-span-1">
                        <Label className="text-xs font-semibold">
                            প্রধান স্বাস্থ্যসমস্যা <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            value={current.health_problem}
                            onChange={(e) => setCurrent({ ...current, health_problem: e.target.value })}
                            placeholder="যেমন: জ্বর, ডায়াবেটিস, প্রেশার"
                            className="h-9 text-xs rounded-xl bg-background"
                            disabled={disabled}
                        />
                    </div>

                    {/* 12. স্বাস্থ্য কার্ড হালনাগাদ (হ্যাঁ/না) */}
                    <div className="grid gap-1">
                        <Label className="text-xs font-semibold">স্বাস্থ্য কার্ড হালনাগাদ (হ্যাঁ/না)</Label>
                        <select
                            value={current.health_card_updated}
                            onChange={(e) => setCurrent({ ...current, health_card_updated: e.target.value as 'হ্যাঁ' | 'না' })}
                            className="h-9 rounded-xl border border-input bg-background px-3 text-xs"
                            disabled={disabled}
                        >
                            <option value="না">না</option>
                            <option value="হ্যাঁ">হ্যাঁ</option>
                        </select>
                    </div>

                    {/* 13. আদায়কৃত ফি (টাকা) */}
                    <div className="grid gap-1">
                        <Label className="text-xs font-semibold">আদায়কৃত ফি (টাকা)</Label>
                        <Input
                            type="number"
                            min="0"
                            value={current.fee_amount}
                            onChange={(e) => setCurrent({ ...current, fee_amount: e.target.value })}
                            placeholder="0"
                            className="h-9 text-xs rounded-xl bg-background"
                            disabled={disabled}
                        />
                    </div>

                    {/* 14. ফি মওকুফের কারণ (প্রযোজ্য ক্ষেত্রে) */}
                    <div className="grid gap-1 sm:col-span-2 lg:col-span-2">
                        <Label className="text-xs font-semibold">ফি মওকুফের কারণ (প্রযোজ্য ক্ষেত্রে)</Label>
                        <Input
                            value={current.fee_waiver_reason}
                            onChange={(e) => setCurrent({ ...current, fee_waiver_reason: e.target.value })}
                            placeholder="ফি মওকুফ করা হলে কারণ লিখুন (যেমন: অতিদরিদ্র / বয়স্ক / প্রতিবন্ধি)"
                            className="h-9 text-xs rounded-xl bg-background"
                            disabled={disabled}
                        />
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                    {editingIndex !== null && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setEditingIndex(null);
                                setCurrent({ ...emptyPatient });
                            }}
                            className="rounded-xl text-xs"
                        >
                            বাতিল
                        </Button>
                    )}
                    <Button
                        type="button"
                        size="sm"
                        onClick={handleAddOrUpdate}
                        disabled={disabled}
                        className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold"
                    >
                        <Plus className="size-3.5 mr-1" />
                        {editingIndex !== null ? 'তালিকা আপডেট করুন' : 'তালিকায় যুক্ত করুন'}
                    </Button>
                </div>
            </div>

            {/* Added Beneficiaries Table */}
            <div className="rounded-2xl border border-border/80 bg-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/40 px-4 py-3 border-b">
                    <div className="flex items-center gap-2">
                        <Users className="size-4 text-amber-600" />
                        <span className="text-xs font-bold text-foreground">
                            যুক্তকৃত সেবাগ্রহীতার তালিকা ({patients.length} জন)
                        </span>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        মোট আদায়কৃত ফি: ৳{totalFee.toLocaleString()}
                    </span>
                </div>

                {patients.length === 0 ? (
                    <div className="p-8 text-center text-xs text-muted-foreground">
                        এখনও কোনো সেবাগ্রহীতা যুক্ত করা হয়নি। উপরের ফর্ম পূরণ করে &quot;তালিকায় যুক্ত করুন&quot; বাটনে ক্লিক করুন।
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-muted/30 text-[11px] font-semibold text-muted-foreground border-b">
                                <tr>
                                    <th className="p-2.5 whitespace-nowrap">ক্রম</th>
                                    <th className="p-2.5 whitespace-nowrap">নাম</th>
                                    <th className="p-2.5 whitespace-nowrap">বয়স / লিঙ্গ</th>
                                    <th className="p-2.5 whitespace-nowrap">মোবাইল</th>
                                    <th className="p-2.5 whitespace-nowrap">সদস্য ও সমিতি</th>
                                    <th className="p-2.5 whitespace-nowrap">সম্পর্ক</th>
                                    <th className="p-2.5 whitespace-nowrap">প্রতিবন্ধি</th>
                                    <th className="p-2.5 whitespace-nowrap">প্রধান স্বাস্থ্যসমস্যা</th>
                                    <th className="p-2.5 whitespace-nowrap">কার্ড হালনাগাদ</th>
                                    <th className="p-2.5 whitespace-nowrap">ফি (৳)</th>
                                    <th className="p-2.5 whitespace-nowrap">মওকুফের কারণ</th>
                                    <th className="p-2.5 text-right whitespace-nowrap">অ্যাকশন</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                                {patients.map((p, idx) => (
                                    <tr key={p.id || idx} className="hover:bg-muted/20">
                                        <td className="p-2.5 font-semibold">{idx + 1}</td>
                                        <td className="p-2.5 font-medium whitespace-nowrap">{p.patient_name}</td>
                                        <td className="p-2.5 whitespace-nowrap">
                                            {p.age} {p.age_unit} • {p.gender}
                                        </td>
                                        <td className="p-2.5 whitespace-nowrap">{p.mobile || '—'}</td>
                                        <td className="p-2.5 whitespace-nowrap">
                                            {p.is_member === 'হ্যাঁ'
                                                ? `হ্যাঁ (${p.samity_name_code}${p.member_no ? `, #${p.member_no}` : ''})`
                                                : 'না'}
                                        </td>
                                        <td className="p-2.5 whitespace-nowrap">{p.relation || '—'}</td>
                                        <td className="p-2.5 whitespace-nowrap">{p.is_disabled}</td>
                                        <td className="p-2.5 max-w-[180px] truncate" title={p.health_problem}>
                                            {p.health_problem}
                                        </td>
                                        <td className="p-2.5 whitespace-nowrap">{p.health_card_updated}</td>
                                        <td className="p-2.5 font-semibold whitespace-nowrap">৳{Number(p.fee_amount || 0).toLocaleString()}</td>
                                        <td className="p-2.5 max-w-[140px] truncate" title={p.fee_waiver_reason}>
                                            {p.fee_waiver_reason || '—'}
                                        </td>
                                        <td className="p-2.5 text-right whitespace-nowrap">
                                            <div className="inline-flex items-center gap-1">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-7"
                                                    onClick={() => handleEdit(idx)}
                                                    disabled={disabled}
                                                >
                                                    <Edit2 className="size-3.5" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-7 text-destructive hover:text-destructive"
                                                    onClick={() => handleRemove(idx)}
                                                    disabled={disabled}
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
