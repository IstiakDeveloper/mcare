import { Head, Link, router } from '@inertiajs/react';
import {
    Activity,
    AlertCircle,
    Building2,
    Calendar,
    CheckCircle2,
    Coins,
    DollarSign,
    Download,
    Droplet,
    FileSpreadsheet,
    FileText,
    Filter,
    HeartPulse,
    Home,
    Layers,
    MapPin,
    Phone,
    ChevronRight,
    Printer,
    RefreshCw,
    Search,
    Stethoscope,
    Tent,
    TrendingUp,
    User,
    UserCheck,
    Users,
    X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/utils';
import { dashboard } from '@/routes';
import type { BranchOption, DailyActivity, FeeCollection, HealthCamp } from '@/types/mcare';

type HouseholdRecord = {
    activity_id: number;
    date: string;
    branch_name: string;
    samity_name: string;
    village: string;
    officer_name: string;
    household_head: string;
    member_count: number;
    member_number: string;
    phone: string;
    has_pregnant: boolean;
    pregnant_months?: string | null;
    has_anc: boolean;
    has_tt: boolean;
    has_postnatal: boolean;
    delivery_place?: string | null;
    has_pnc: boolean;
    child_nutrition_issue: boolean;
    nutrition_types?: string[];
    has_disability: boolean;
    disability_gender?: string | null;
    elderly_diseases?: Record<string, { affected: boolean; regular_medication: boolean }>;
    has_general_illness: boolean;
    general_illness_desc?: string | null;
};

type PatientRecord = {
    activity_id: number;
    date: string;
    branch_name: string;
    clinic_type: string;
    officer_name: string;
    patient_name: string;
    patient_age: string | number;
    patient_gender: string;
    patient_type: string;
    has_card: boolean;
    disease: string;
    advice: string;
};

type BranchMatrixItem = {
    branch_id: number;
    name: string;
    code: string;
    activities_count: number;
    beneficiaries_count: number;
    total_fee_collected: number;
    diabetes_tests_count: number;
    households_visited: number;
};

type OfficerMatrixItem = {
    user_id: number;
    name: string;
    employee_code: string;
    branch_name: string;
    activities_count: number;
    beneficiaries_count: number;
    households_visited: number;
    total_fee_collected: number;
};

type OfficerOption = {
    id: number;
    name: string;
    employee_code?: string | null;
    designation?: string | null;
    branch_id?: number | null;
    branch_name?: string | null;
};

type EmployeeSubmission = {
    date: string;
    source: string;
    work_type: string;
    location: string;
    quantity: string;
    fee: number | null;
    description: string;
};

type IllnessSummary = {
    diabetes_affected: number;
    diabetes_medication: number;
    hypertension_affected: number;
    hypertension_medication: number;
    tuberculosis_affected: number;
    tuberculosis_medication: number;
    kidney_disease_affected: number;
    kidney_disease_medication: number;
    eye_disease_affected: number;
    eye_disease_medication: number;
    asthma_affected: number;
    asthma_medication: number;
    malnutrition_affected: number;
    malnutrition_medication: number;
    other_chronic_affected: number;
    other_chronic_medication: number;
    pregnant: number;
    anc: number;
    tt: number;
    delivered: number;
    pnc: number;
    stunting: number;
    wasting: number;
    underweight: number;
    disabled: number;
    general_illness: number;
    general_treated: number;
    diabetes_tests: number;
    diabetes_tests_member: number;
    diabetes_tests_non_member: number;
    static_patients: number;
};

type IllnessRecipient = {
    name: string;
    role: string;
    branch_name: string;
    count: number;
};

type IllnessReport = {
    summary: IllnessSummary;
    breakdown: Partial<Record<keyof IllnessSummary, IllnessRecipient[]>>;
    static_diseases: { disease: string; patients: number; recipients: IllnessRecipient[] }[];
};

const ILLNESS_POINTS: { key: keyof IllnessSummary; label: string; unit: string }[] = [
    { key: 'diabetes_affected', label: 'ডায়াবেটিস', unit: 'খানা' },
    { key: 'diabetes_medication', label: 'ডায়াবেটিস — নিয়মিত ওষুধ', unit: 'খানা' },
    { key: 'hypertension_affected', label: 'উচ্চ রক্তচাপ', unit: 'খানা' },
    { key: 'hypertension_medication', label: 'উচ্চ রক্তচাপ — নিয়মিত ওষুধ', unit: 'খানা' },
    { key: 'tuberculosis_affected', label: 'যক্ষা', unit: 'খানা' },
    { key: 'tuberculosis_medication', label: 'যক্ষা — নিয়মিত ওষুধ', unit: 'খানা' },
    { key: 'kidney_disease_affected', label: 'কিডনি রোগ', unit: 'খানা' },
    { key: 'kidney_disease_medication', label: 'কিডনি রোগ — নিয়মিত ওষুধ', unit: 'খানা' },
    { key: 'eye_disease_affected', label: 'চোখের রোগ', unit: 'খানা' },
    { key: 'eye_disease_medication', label: 'চোখের রোগ — নিয়মিত ওষুধ', unit: 'খানা' },
    { key: 'asthma_affected', label: 'হাঁপানি', unit: 'খানা' },
    { key: 'asthma_medication', label: 'হাঁপানি — নিয়মিত ওষুধ', unit: 'খানা' },
    { key: 'malnutrition_affected', label: 'বয়স্ক অপুষ্টি', unit: 'খানা' },
    { key: 'malnutrition_medication', label: 'বয়স্ক অপুষ্টি — নিয়মিত ওষুধ', unit: 'খানা' },
    { key: 'other_chronic_affected', label: 'অন্যান্য দীর্ঘমেয়াদি রোগ', unit: 'খানা' },
    { key: 'other_chronic_medication', label: 'অন্যান্য দীর্ঘমেয়াদি — নিয়মিত ওষুধ', unit: 'খানা' },
    { key: 'pregnant', label: 'গর্ভবতী', unit: 'খানা' },
    { key: 'anc', label: 'ANC', unit: 'খানা' },
    { key: 'tt', label: 'TT টিকা', unit: 'খানা' },
    { key: 'delivered', label: 'প্রসব', unit: 'খানা' },
    { key: 'pnc', label: 'PNC', unit: 'খানা' },
    { key: 'stunting', label: 'স্টান্টিং', unit: 'খানা' },
    { key: 'wasting', label: 'ওয়েস্টিং', unit: 'খানা' },
    { key: 'underweight', label: 'আন্ডারওয়েট', unit: 'খানা' },
    { key: 'disabled', label: 'প্রতিবন্ধী', unit: 'খানা' },
    { key: 'general_illness', label: 'সাধারণ অসুস্থ', unit: 'জন' },
    { key: 'general_treated', label: 'সাধারণ অসুস্থ — চিকিৎসা নিয়েছেন', unit: 'জন' },
    { key: 'diabetes_tests', label: 'ডায়াবেটিস পরীক্ষা', unit: 'জন' },
    { key: 'diabetes_tests_member', label: 'ডায়াবেটিস পরীক্ষা — সদস্য', unit: 'জন' },
    { key: 'diabetes_tests_non_member', label: 'ডায়াবেটিস পরীক্ষা — অ-সদস্য', unit: 'জন' },
    { key: 'static_patients', label: 'স্ট্যাটিক ক্লিনিক রোগী', unit: 'জন' },
];

type EmployeeReport = {
    requires_selection: boolean;
    employee: {
        id: number;
        name: string;
        employee_code: string;
        designation: string;
        branch_name: string;
    } | null;
    summary: {
        total_submissions: number;
        field_activities: number;
        health_camps: number;
        fee_collections: number;
        health_cards: number;
        total_fee_amount: number;
    };
    by_type: { work_type: string; source: string; count: number }[];
    submissions: EmployeeSubmission[];
};

type ReferralEmployeeRow = {
    user_id: number;
    name: string;
    employee_code: string;
    designation: string;
    branch_name: string;
    referred_count: number;
    went_count: number;
    pending_count: number;
    did_not_go_count: number;
};

type ReferralMemberRow = {
    id: number;
    referral_date: string;
    member_name: string;
    member_code: string;
    phone: string;
    village_or_samity: string;
    reason: string;
    status: string;
    medicines: string;
    treatment: string;
    employee_name: string;
    branch_name: string;
};

type FollowUpReportRow = {
    id: number;
    follow_up_date: string;
    type: string;
    member_name: string;
    phone: string;
    village_or_samity: string;
    previous_treatment: string;
    outcome: string;
    medicines: string;
    treatment: string;
    employee_name: string;
    branch_name: string;
};

type FollowUpReport = {
    summary: { total: number; referred: number; custom: number; went: number; did_not_go: number };
    rows: FollowUpReportRow[];
};

type ReferralReport = {
    summary: { total: number; pending: number; went: number; did_not_go: number };
    employees: ReferralEmployeeRow[];
    members: ReferralMemberRow[];
};

const REFERRAL_STATUS_LABELS: Record<string, string> = {
    pending: 'অপেক্ষমাণ',
    went: 'গিয়েছে',
    did_not_go: 'যায়নি',
};

const FOLLOW_UP_TYPE_LABELS: Record<string, string> = {
    referred: 'Referred Follow Up',
    custom: 'Custom Follow Up',
};

type Props = {
    reportType: 'activities' | 'households' | 'fee_collections' | 'patients' | 'branches' | 'officers' | 'employee' | 'illness' | 'referral' | 'followup';
    filters: {
        start_date: string;
        end_date: string;
        branch_id: string;
        user_id?: string;
        report_type: string;
        status?: string;
        followup_type?: string;
    };
    summary: {
        total_activities: number;
        total_health_camps: number;
        total_fee_amount: number;
        total_fee_count: number;
        total_diabetes_tests: number;
        total_households_visited: number;
        total_clinical_patients: number;
    };
    activities: DailyActivity[];
    healthCamps: HealthCamp[];
    feeCollections: FeeCollection[];
    householdRecords: HouseholdRecord[];
    patientRecords: PatientRecord[];
    branchMatrix: BranchMatrixItem[];
    officerMatrix: OfficerMatrixItem[];
    employeeReport?: EmployeeReport | null;
    illnessReport?: IllnessReport | null;
    referralReport?: ReferralReport | null;
    followUpReport?: FollowUpReport | null;
    branches: BranchOption[];
    officers?: OfficerOption[];
    today: string;
    user: {
        id: number;
        name: string;
        role: any;
        is_admin?: boolean;
        is_branch_manager?: boolean;
        branch_name: string;
    };
};

function illnessRowsAllOpen(report: IllnessReport, openRows: Record<string, boolean>): boolean {
    const keys: string[] = ILLNESS_POINTS.filter((point) => report.summary[point.key] > 0).map((point) => point.key);
    report.static_diseases.forEach((item) => {
        if (item.patients > 0) {
            keys.push(`static:${item.disease}`);
        }
    });

    return keys.length > 0 && keys.every((key) => openRows[key]);
}

function appendIllnessExportRows(
    rows: string[][],
    label: string,
    unit: string,
    total: number,
    recipients: IllnessRecipient[],
): void {
    if (recipients.length === 0) {
        rows.push([label, unit, String(total), '', '', '', '']);

        return;
    }

    recipients.forEach((recipient) => {
        rows.push([
            label,
            unit,
            String(total),
            recipient.name,
            recipient.role,
            recipient.branch_name,
            String(recipient.count),
        ]);
    });
}

function IllnessRecipientList({ recipients }: { recipients: IllnessRecipient[] }) {
    if (recipients.length === 0) {
        return <p className="px-1 py-1 text-[11px] text-muted-foreground">এই সংখ্যার জন্য সেবাগ্রহীতার নাম নেই।</p>;
    }

    return (
        <div className="max-h-64 overflow-y-auto rounded-lg border border-border/70 bg-muted/20 px-3 py-2 print:max-h-none print:overflow-visible print:border-black print:bg-transparent">
            <div className="mb-1.5 grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] gap-3 text-[10px] font-bold tracking-wide text-muted-foreground uppercase print:text-black">
                <span>যাদের সেবা দেওয়া হয়েছে</span>
                <span>শাখা</span>
                <span className="text-right">সংখ্যা</span>
            </div>
            <ul className="space-y-1.5">
                {recipients.map((recipient) => (
                    <li
                        key={`${recipient.name}-${recipient.role}-${recipient.branch_name}`}
                        className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] items-center gap-3"
                    >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                            <User className="size-3.5 shrink-0 text-primary print:text-black" />
                            <span className="min-w-0">
                                <span className="block truncate font-bold text-foreground">{recipient.name}</span>
                                <span className="block truncate text-[10px] text-muted-foreground print:text-black">{recipient.role}</span>
                            </span>
                        </span>
                        <span className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground print:text-black">
                            <Building2 className="size-3 shrink-0" />
                            <span className="truncate">{recipient.branch_name}</span>
                        </span>
                        <span className="text-right font-semibold text-foreground tabular-nums">{recipient.count}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function IllnessMetricRows({
    rowKey,
    label,
    unit,
    total,
    recipients,
    open,
    onToggle,
}: {
    rowKey: string;
    label: string;
    unit: string;
    total: number;
    recipients: IllnessRecipient[];
    open: boolean;
    onToggle: () => void;
}) {
    const expandable = total > 0;

    return (
        <>
            <tr className={expandable ? 'cursor-pointer hover:bg-muted/20' : undefined} onClick={expandable ? onToggle : undefined}>
                <td className="px-3 py-2 font-semibold text-foreground">{label}</td>
                <td className="px-3 py-2 text-muted-foreground print:text-black">{unit}</td>
                <td className="px-3 py-2 text-right">
                    {expandable ? (
                        <button
                            type="button"
                            aria-expanded={open}
                            aria-controls={`illness-breakdown-${rowKey}`}
                            onClick={(event) => {
                                event.stopPropagation();
                                onToggle();
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 text-base font-bold text-primary tabular-nums hover:underline"
                        >
                            <ChevronRight className={`size-3.5 transition-transform print:hidden ${open ? 'rotate-90' : ''}`} />
                            {total}
                        </button>
                    ) : (
                        <span className="text-base font-bold text-muted-foreground tabular-nums">{total}</span>
                    )}
                </td>
            </tr>
            {open && expandable && (
                <tr id={`illness-breakdown-${rowKey}`} className="bg-muted/10 print:bg-transparent">
                    <td colSpan={3} className="px-3 py-2">
                        <IllnessRecipientList recipients={recipients} />
                    </td>
                </tr>
            )}
        </>
    );
}

const REPORT_TITLES: Record<string, string> = {
    activities: 'Field Activities Summary',
    households: 'Household Visits Register',
    fee_collections: 'Fee & Diabetes Register',
    patients: 'Clinical Consultations Register',
    branches: 'Branch Performance Matrix',
    officers: 'Officer Performance Summary',
    employee: 'Employee Work Report',
    illness: 'Illness & Disease Report',
    referral: 'Referral Report',
    followup: 'Follow-up Report',
    health_camps: 'Health Camps Report (স্বাস্থ্য ক্যাম্প রিপোর্ট)',
};

export default function ReportsIndex({
    reportType = 'activities',
    filters,
    summary,
    activities = [],
    healthCamps = [],
    feeCollections = [],
    householdRecords = [],
    patientRecords = [],
    branchMatrix = [],
    officerMatrix = [],
    employeeReport = null,
    illnessReport = null,
    referralReport = null,
    followUpReport = null,
    branches = [],
    officers = [],
    today,
    user,
}: Props) {
    const activeTab = filters.report_type || reportType;
    const [startDate, setStartDate] = useState(filters.start_date || today);
    const [endDate, setEndDate] = useState(filters.end_date || today);
    const [branchId, setBranchId] = useState(filters.branch_id || 'all');
    const [userId, setUserId] = useState(filters.user_id || 'all');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [followupType, setFollowupType] = useState(filters.followup_type || 'all');
    const [officerSearch, setOfficerSearch] = useState('');
    const [openIllnessRows, setOpenIllnessRows] = useState<Record<string, boolean>>({});

    useEffect(() => {
        setStartDate(filters.start_date || today);
        setEndDate(filters.end_date || today);
        setBranchId(filters.branch_id || 'all');
        setUserId(filters.user_id || 'all');
        setStatusFilter(filters.status || 'all');
        setFollowupType(filters.followup_type || 'all');
    }, [filters.start_date, filters.end_date, filters.branch_id, filters.user_id, filters.status, filters.followup_type, today]);

    const isPrivileged = Boolean(user.is_admin || user.is_branch_manager || user.role?.slug === 'admin' || user.role?.slug === 'branch-manager');

    // Filter officers for dropdown based on chosen branch
    const filteredOfficersForDropdown = officers.filter((off) => {
        if (branchId !== 'all' && String(off.branch_id) !== String(branchId)) {
            return false;
        }

        if (activeTab !== 'employee') {
            return true;
        }

        const query = officerSearch.trim().toLowerCase();

        if (!query) {
            return true;
        }

        return [off.name, off.employee_code, off.designation]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(query));
    });

    const applyFilter = (newTab?: string, newStart?: string, newEnd?: string, newBranch?: string, newUser?: string, newStatus?: string, newType?: string) => {
        const t = newTab ?? activeTab;
        const s = newStart ?? startDate;
        const e = newEnd ?? endDate;
        const b = newBranch ?? branchId;
        const u = newUser ?? userId;

        router.get(
            '/reports',
            {
                report_type: t,
                start_date: s,
                end_date: e,
                branch_id: b,
                user_id: u,
                status: newStatus ?? statusFilter,
                followup_type: newType ?? followupType,
            },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleQuickDate = (type: 'today' | 'yesterday' | 'this_week' | 'this_month') => {
        const now = new Date();
        let s = today;
        let e = today;

        if (type === 'today') {
            s = today;
            e = today;
        } else if (type === 'yesterday') {
            const y = new Date();
            y.setDate(y.getDate() - 1);
            s = y.toISOString().split('T')[0];
            e = s;
        } else if (type === 'this_week') {
            const first = new Date(now.setDate(now.getDate() - now.getDay() + 1));
            s = first.toISOString().split('T')[0];
            e = today;
        } else if (type === 'this_month') {
            const first = new Date(now.getFullYear(), now.getMonth(), 1);
            s = first.toISOString().split('T')[0];
            e = today;
        }

        setStartDate(s);
        setEndDate(e);
        applyFilter(activeTab, s, e, branchId, userId);
    };

    const handlePrint = () => {
        window.print();
    };

    // EXCEL / CSV EXPORT (UTF-8 BOM supported for Microsoft Excel in Bengali)
    const exportToExcel = () => {
        let rows: string[][] = [];
        let filename = `Mcare_Report_${activeTab}_${startDate}_to_${endDate}.csv`;

        if (activeTab === 'activities') {
            rows.push(['SL', 'Date', 'Branch', 'Activity Type', 'Samity / Location', 'Attendees / Beneficiaries', 'Assigned Officer']);
            activities.forEach((act, idx) => {
                const data = act.form_data || {};
                const attendees = data.attendees_count || data.patients_served || data.members_visited || (Array.isArray(data.patients) ? data.patients.length : '0');
                rows.push([
                    String(idx + 1),
                    act.activity_date,
                    act.branch?.name || '',
                    act.task_subtype?.name || act.task_type?.name || '',
                    (data.samity_name as string) || act.samity?.name || '',
                    String(attendees),
                    act.user?.name || '',
                ]);
            });
        } else if (activeTab === 'households') {
            rows.push(['SL', 'Date', 'Branch', 'Samity', 'Village', 'Household Head', 'Members', 'Pregnant Mother', 'Postnatal Mother', 'Child Nutrition Issue', 'Disability', 'Chronic Illness', 'Officer']);
            householdRecords.forEach((h, idx) => {
                const diseases = Object.keys(h.elderly_diseases || {}).join(', ');
                rows.push([
                    String(idx + 1),
                    h.date,
                    h.branch_name,
                    h.samity_name,
                    h.village,
                    h.household_head,
                    String(h.member_count),
                    h.has_pregnant ? 'Yes' : 'No',
                    h.has_postnatal ? 'Yes' : 'No',
                    h.child_nutrition_issue ? 'Yes' : 'No',
                    h.has_disability ? 'Yes' : 'No',
                    diseases || 'None',
                    h.officer_name,
                ]);
            });
        } else if (activeTab === 'fee_collections') {
            rows.push(['SL', 'Date', 'Branch', 'Beneficiary Name', 'Type', 'Age', 'Phone', 'Samity / Village', 'Fee Category', 'Diabetes Reading', 'Fee Amount (BDT)', 'Officer', 'Remarks']);
            feeCollections.forEach((f, idx) => {
                rows.push([
                    String(idx + 1),
                    f.collection_date,
                    f.branch?.name || '',
                    f.beneficiary_name,
                    f.beneficiary_type,
                    f.age ? `${f.age} yrs` : '',
                    f.phone || '',
                    f.location_info || '',
                    f.collection_type,
                    f.diabetes_reading || '',
                    String(f.amount),
                    f.user?.name || '',
                    f.notes || '',
                ]);
            });
            rows.push(['', '', '', '', '', '', '', '', '', 'Grand Total:', String(summary.total_fee_amount), '', '']);
        } else if (activeTab === 'patients') {
            rows.push(['SL', 'Date', 'Branch', 'Clinic Type', 'Patient Name', 'Age', 'Gender', 'Health Card', 'Diagnosis / Illness', 'Services & Advice', 'Officer']);
            patientRecords.forEach((p, idx) => {
                rows.push([
                    String(idx + 1),
                    p.date,
                    p.branch_name,
                    p.clinic_type,
                    p.patient_name,
                    String(p.patient_age),
                    p.patient_gender,
                    p.has_card ? 'Yes' : 'No',
                    p.disease,
                    p.advice,
                    p.officer_name,
                ]);
            });
        } else if (activeTab === 'branches') {
            rows.push(['SL', 'Branch Name', 'Branch Code', 'Total Activities', 'Total Beneficiaries', 'Households Visited', 'Diabetes Tests', 'Total Fee Collected (BDT)']);
            branchMatrix.forEach((b, idx) => {
                rows.push([
                    String(idx + 1),
                    b.name,
                    b.code,
                    String(b.activities_count),
                    String(b.beneficiaries_count),
                    String(b.households_visited),
                    String(b.diabetes_tests_count),
                    String(b.total_fee_collected),
                ]);
            });
        } else if (activeTab === 'officers') {
            rows.push(['SL', 'Officer Name', 'Employee Code', 'Branch', 'Total Activities', 'Beneficiaries Served', 'Households Visited', 'Total Fee Collected (BDT)']);
            officerMatrix.forEach((o, idx) => {
                rows.push([
                    String(idx + 1),
                    o.name,
                    o.employee_code,
                    o.branch_name,
                    String(o.activities_count),
                    String(o.beneficiaries_count),
                    String(o.households_visited),
                    String(o.total_fee_collected),
                ]);
            });
        } else if (activeTab === 'employee') {
            const employee = employeeReport?.employee;
            const safeName = (employee?.name || 'employee').replace(/[^\w-]+/g, '_');
            filename = `Mcare_Employee_Report_${safeName}_${startDate}_to_${endDate}.csv`;

            if (!employeeReport?.employee) {
                rows.push(['Employee Work Report']);
                rows.push(['Select an employee and a date range to export this report.']);
            } else {
                const employee = employeeReport.employee;
                const reportSummary = employeeReport.summary;
                rows.push(['Employee Work Report']);
                rows.push(['Name', employee.name]);
                rows.push(['Employee Code', employee.employee_code]);
                rows.push(['Designation', employee.designation]);
                rows.push(['Branch', employee.branch_name]);
                rows.push(['Period', `${startDate} to ${endDate}`]);
                rows.push([]);
                rows.push(['Summary']);
                rows.push(['Total Submissions', String(reportSummary.total_submissions)]);
                rows.push(['Field Activities', String(reportSummary.field_activities)]);
                rows.push(['Health Camps', String(reportSummary.health_camps)]);
                rows.push(['Fee Collections', String(reportSummary.fee_collections)]);
                rows.push(['Health Cards', String(reportSummary.health_cards)]);
                rows.push(['Total Fee (BDT)', String(reportSummary.total_fee_amount)]);
                rows.push([]);
                rows.push(['Work Type', 'Source', 'Count']);
                employeeReport.by_type.forEach((item) => {
                    rows.push([item.work_type, item.source, String(item.count)]);
                });
                rows.push([]);
                rows.push(['SL', 'Date', 'Source', 'Work Type', 'Location', 'Quantity', 'Fee (BDT)', 'Description']);
                employeeReport.submissions.forEach((row, idx) => {
                    rows.push([
                        String(idx + 1),
                        row.date,
                        row.source,
                        row.work_type,
                        row.location,
                        row.quantity,
                        row.fee === null ? '' : String(row.fee),
                        row.description,
                    ]);
                });
            }
        } else if (activeTab === 'illness' && illnessReport) {
            filename = `Mcare_Illness_Report_${startDate}_to_${endDate}.csv`;
            rows.push(['Illness & Disease Report']);
            rows.push(['Period', `${startDate} to ${endDate}`]);
            rows.push(['Branch', selectedBranchName]);
            rows.push(['Employee', selectedOfficerName]);
            rows.push([]);
            rows.push(['Point', 'Unit', 'Total', 'Name', 'Role', 'Branch', 'Count']);
            ILLNESS_POINTS.forEach((point) => {
                appendIllnessExportRows(
                    rows,
                    point.label,
                    point.unit,
                    illnessReport.summary[point.key],
                    illnessReport.breakdown[point.key] ?? [],
                );
            });
            if (illnessReport.static_diseases.length > 0) {
                rows.push([]);
                rows.push(['Static clinic disease', 'Unit', 'Patients', 'Name', 'Role', 'Branch', 'Count']);
                illnessReport.static_diseases.forEach((item) => {
                    appendIllnessExportRows(rows, item.disease, 'জন', item.patients, item.recipients ?? []);
                });
            }
        } else if (activeTab === 'referral' && referralReport) {
            filename = `Mcare_Referral_Report_${startDate}_to_${endDate}.csv`;
            rows.push(['Referral Report']);
            rows.push(['Period', `${startDate} to ${endDate}`]);
            rows.push(['Branch', selectedBranchName]);
            rows.push(['Employee', selectedOfficerName]);
            rows.push([]);
            rows.push(['Summary']);
            rows.push(['Total Referred', String(referralReport.summary.total)]);
            rows.push(['Went', String(referralReport.summary.went)]);
            rows.push(['Pending', String(referralReport.summary.pending)]);
            rows.push(['Did Not Go', String(referralReport.summary.did_not_go)]);
            rows.push([]);
            rows.push(['Name', 'Code', 'Designation', 'Branch', 'Referred', 'Went', 'Pending', 'Did Not Go']);
            referralReport.employees.forEach((row) => {
                rows.push([
                    row.name,
                    row.employee_code,
                    row.designation,
                    row.branch_name,
                    String(row.referred_count),
                    String(row.went_count),
                    String(row.pending_count),
                    String(row.did_not_go_count),
                ]);
            });
            rows.push([]);
            rows.push(['Date', 'Member', 'Code', 'Phone', 'Village / Samity', 'Reason', 'Status', 'Medicines', 'Treatment', 'Referred By', 'Branch']);
            referralReport.members.forEach((row) => {
                rows.push([
                    row.referral_date,
                    row.member_name,
                    row.member_code,
                    row.phone,
                    row.village_or_samity,
                    row.reason,
                    REFERRAL_STATUS_LABELS[row.status] || row.status,
                    row.medicines,
                    row.treatment,
                    row.employee_name,
                    row.branch_name,
                ]);
            });
        } else if (activeTab === 'followup' && followUpReport) {
            filename = `Mcare_Followup_Report_${startDate}_to_${endDate}.csv`;
            rows.push(['Follow-up Report']);
            rows.push(['Period', `${startDate} to ${endDate}`]);
            rows.push(['Branch', selectedBranchName]);
            rows.push(['Employee', selectedOfficerName]);
            rows.push([]);
            rows.push(['Summary']);
            rows.push(['Total', String(followUpReport.summary.total)]);
            rows.push(['Referred Follow Up', String(followUpReport.summary.referred)]);
            rows.push(['Custom Follow Up', String(followUpReport.summary.custom)]);
            rows.push(['Went', String(followUpReport.summary.went)]);
            rows.push(['Did Not Go', String(followUpReport.summary.did_not_go)]);
            rows.push([]);
            rows.push(['Date', 'Type', 'Member', 'Phone', 'Village / Samity', 'Previous Treatment', 'Outcome', 'Medicines', 'Treatment', 'Employee', 'Branch']);
            followUpReport.rows.forEach((row) => {
                rows.push([
                    row.follow_up_date,
                    FOLLOW_UP_TYPE_LABELS[row.type] || row.type,
                    row.member_name,
                    row.phone,
                    row.village_or_samity,
                    row.previous_treatment,
                    REFERRAL_STATUS_LABELS[row.outcome] || row.outcome,
                    row.medicines,
                    row.treatment,
                    row.employee_name,
                    row.branch_name,
                ]);
            });
        } else if (activeTab === 'health_camps') {
            filename = `MCare_Health_Camps_${startDate}_to_${endDate}.csv`;
            rows.push(['Date', 'Branch', 'Camp Name', 'Location', 'Patients Served', 'Members', 'Disabled', 'Card Updated', 'Fee Collected (BDT)', 'Officer']);
            healthCamps.forEach((camp) => {
                const sd = (camp.service_data || {}) as Record<string, unknown>;
                rows.push([
                    camp.activity_date,
                    camp.branch?.name || '-',
                    String(sd.camp_name || 'Health Camp'),
                    String(sd.location || '-'),
                    String(sd.patients_served ?? 0),
                    String(sd.member_count ?? 0),
                    String(sd.disability_count ?? 0),
                    String(sd.card_updated_count ?? 0),
                    String(sd.total_fee_collected ?? 0),
                    camp.entered_by?.name || '-',
                ]);
            });
        }

        const csvContent = '\uFEFF' + rows.map((e) => e.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const selectedBranchName = branchId !== 'all' ? branches.find((b) => String(b.id) === branchId)?.name : 'All Branches (সকল শাখা)';
    const selectedOfficerName = userId !== 'all' ? officers.find((o) => String(o.id) === userId)?.name : 'All Officers (সকল কর্মকর্তা)';
    const currentTabTitle = REPORT_TITLES[activeTab] || 'Official Report';

    return (
        <>
            <Head title="Reports & Analytics — M Care Health System" />

            {/* EMBEDDED PRINT STYLE INJECTION FOR PURE A4 WORD DOCUMENT FORMAT */}
            <style>{`
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 12mm 10mm 14mm 10mm;
                    }
                    html, body {
                        background: #ffffff !important;
                        color: #000000 !important;
                        height: auto !important;
                        overflow: visible !important;
                    }
                    [data-slot="sidebar"],
                    [data-slot="sidebar-header"],
                    [data-sidebar],
                    header,
                    nav,
                    aside,
                    footer,
                    [data-mobile-nav],
                    [data-sonner-toaster] {
                        display: none !important;
                    }
                    [data-slot="sidebar-wrapper"],
                    [data-slot="sidebar-inset"] {
                        display: block !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        min-height: 0 !important;
                        height: auto !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        background: #ffffff !important;
                        box-shadow: none !important;
                        border: 0 !important;
                        border-radius: 0 !important;
                        overflow: visible !important;
                    }
                    #official-report {
                        width: 100% !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        background: #ffffff !important;
                        color: #000000 !important;
                        box-shadow: none !important;
                    }
                    #official-report .screen-only {
                        display: none !important;
                    }
                    #official-report,
                    #official-report * {
                        color: #000000 !important;
                        background: transparent !important;
                        box-shadow: none !important;
                    }
                    #official-report {
                        background: #ffffff !important;
                    }
                    #official-report th {
                        background: #f0f0f0 !important;
                    }
                    #official-report .print-letterhead {
                        display: block !important;
                    }
                    #official-report .print-signature {
                        display: grid !important;
                    }
                    table {
                        width: 100% !important;
                        border-collapse: collapse !important;
                        page-break-inside: auto;
                    }
                    tr {
                        page-break-inside: avoid !important;
                        page-break-after: auto;
                    }
                    thead {
                        display: table-header-group !important;
                    }
                    tfoot {
                        display: table-footer-group !important;
                    }
                    th, td {
                        border: 1px solid #222222 !important;
                        padding: 4px 6px !important;
                        font-size: 8.5pt !important;
                        color: #000000 !important;
                        background: #ffffff !important;
                    }
                    th {
                        background-color: #f0f0f0 !important;
                        font-weight: bold !important;
                    }
                }
            `}</style>

            <div id="official-report">
            <div className="print-letterhead hidden text-black font-sans mb-4 border-b-2 border-black pb-3">
                <div className="text-center space-y-0.5">
                    <h1 className="text-lg font-black tracking-wider uppercase">
                        M Care Health Services Management System
                    </h1>
                    <p className="text-xs font-semibold text-gray-800">
                        Department of Primary Healthcare & Field Operations
                    </p>
                    <p className="text-sm font-bold text-black uppercase mt-1">
                        {currentTabTitle}
                    </p>
                </div>

                {/* Formal Reference & Meta Information Table */}
                <div className="mt-3 grid grid-cols-2 gap-2 text-[9pt] border border-black p-2 bg-gray-50/50">
                    <div>
                        <div><strong>Report Period:</strong> {formatDate(startDate)} to {formatDate(endDate)}</div>
                        <div><strong>Target Branch:</strong> {selectedBranchName}</div>
                    </div>
                    <div className="text-right">
                        <div><strong>Designated Officer:</strong> {selectedOfficerName}</div>
                        <div><strong>Generated On:</strong> {formatDate(today)} by {user.name}</div>
                    </div>
                </div>
            </div>

            <div className="print-document-container mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 p-3 md:p-6 pb-24 md:pb-12 print:p-0 print:gap-3">
                {/* SCREEN ONLY HEADER */}
                <div className="screen-only flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-4 rounded-2xl border border-border/80 shadow-2xs">
                    <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs shrink-0">
                            <TrendingUp className="size-5" />
                        </span>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                                    {currentTabTitle}
                                </h1>
                                <Badge className="bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30 text-[10px] font-bold">
                                    A4 Print & Excel Ready
                                </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Choose a report from the Reports menu. Filter by date, branch, and employee, then print or export.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
                        {isPrivileged && (
                            <Button
                                asChild
                                variant="outline"
                                size="sm"
                                className="rounded-xl text-xs font-semibold h-9 gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
                            >
                                <Link href="/admin/users">
                                    <Users className="size-3.5" />
                                    <span>User Management</span>
                                </Link>
                            </Button>
                        )}

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={exportToExcel}
                            className="flex-1 sm:flex-initial rounded-xl text-xs font-semibold h-9 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
                        >
                            <FileSpreadsheet className="size-4 mr-1.5 text-emerald-600" />
                            Export Excel (.csv)
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            onClick={handlePrint}
                            className="flex-1 sm:flex-initial rounded-xl text-xs font-bold h-9 bg-primary text-primary-foreground shadow-xs cursor-pointer"
                        >
                            <Printer className="size-4 mr-1.5" />
                            Print A4 / PDF
                        </Button>
                    </div>
                </div>

                <div className="screen-only rounded-2xl border border-border/80 bg-card p-3.5 shadow-2xs space-y-3">
                    <div className="flex flex-col gap-3">
                        {/* Quick Date Presets */}
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[11px] font-bold text-muted-foreground mr-1 flex items-center gap-1">
                                    <Calendar className="size-3.5" /> Quick Presets:
                                </span>
                                {[
                                    { key: 'today', label: 'Today' },
                                    { key: 'yesterday', label: 'Yesterday' },
                                    { key: 'this_week', label: 'This Week' },
                                    { key: 'this_month', label: 'This Month' },
                                ].map((preset) => (
                                    <button
                                        key={preset.key}
                                        type="button"
                                        onClick={() => handleQuickDate(preset.key as any)}
                                        className="px-2.5 py-1 rounded-lg border border-input bg-background text-[11px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>

                            {/* Active Filter Indicator */}
                            <div className="flex items-center gap-2 text-xs">
                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-muted-foreground">
                                    <Building2 className="size-3" /> {selectedBranchName}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-muted-foreground">
                                    <User className="size-3" /> {selectedOfficerName}
                                </span>
                            </div>
                        </div>

                        {activeTab === 'employee' && isPrivileged && (
                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={officerSearch}
                                    onChange={(e) => setOfficerSearch(e.target.value)}
                                    placeholder="Search employee by name, code, or designation"
                                    className="h-9 rounded-xl bg-background pl-9 text-xs"
                                />
                            </div>
                        )}

                        {/* Date, Branch & User Selector Controls */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 items-center">
                            {/* Start Date */}
                            <div className="flex items-center gap-1.5 text-xs">
                                <span className="font-semibold text-muted-foreground shrink-0">From:</span>
                                <Input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="h-9 text-xs rounded-xl bg-background w-full"
                                />
                            </div>

                            {/* End Date */}
                            <div className="flex items-center gap-1.5 text-xs">
                                <span className="font-semibold text-muted-foreground shrink-0">To:</span>
                                <Input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="h-9 text-xs rounded-xl bg-background w-full"
                                />
                            </div>

                            {/* Branch Selector */}
                            <div>
                                <select
                                    value={branchId}
                                    onChange={(e) => {
                                        const newB = e.target.value;
                                        setBranchId(newB);
                                        applyFilter(activeTab, startDate, endDate, newB, 'all');
                                    }}
                                    className="h-9 w-full rounded-xl border border-input bg-background px-2.5 text-xs font-medium"
                                >
                                    <option value="all">All Branches</option>
                                    {branches.map((b) => (
                                        <option key={b.id} value={b.id}>
                                            {b.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Officer Selector */}
                            <div>
                                <select
                                    value={userId}
                                    onChange={(e) => {
                                        const newU = e.target.value;
                                        setUserId(newU);
                                        applyFilter(activeTab, startDate, endDate, branchId, newU);
                                    }}
                                    disabled={!isPrivileged && officers.length <= 1}
                                    className="h-9 w-full rounded-xl border border-input bg-background px-2.5 text-xs font-medium disabled:opacity-60"
                                >
                                    <option value="all">{activeTab === 'employee' ? 'Select an employee' : 'All Officers'}</option>
                                    {filteredOfficersForDropdown.map((off) => (
                                        <option key={off.id} value={off.id}>
                                            {off.name}
                                            {off.employee_code ? ` (${off.employee_code})` : ''}
                                            {activeTab === 'employee' && off.designation ? ` — ${off.designation}` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Apply Button */}
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => applyFilter(activeTab, startDate, endDate, branchId, userId)}
                                    className="h-9 flex-1 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white cursor-pointer gap-1.5"
                                >
                                    <Filter className="size-3.5" />
                                    Apply Filter
                                </Button>

                                {(branchId !== 'all' || userId !== 'all') && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            setBranchId('all');
                                            setUserId('all');
                                            applyFilter(activeTab, startDate, endDate, 'all', 'all');
                                        }}
                                        className="h-9 px-2 text-xs"
                                        title="Reset filters"
                                    >
                                        <X className="size-4" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {activeTab === 'employee' && employeeReport?.employee && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                        {[
                            { label: 'Total Submissions', value: String(employeeReport.summary.total_submissions) },
                            { label: 'Field Activities', value: String(employeeReport.summary.field_activities) },
                            { label: 'Health Camps', value: String(employeeReport.summary.health_camps) },
                            { label: 'Fee Collections', value: String(employeeReport.summary.fee_collections) },
                            { label: 'Health Cards', value: String(employeeReport.summary.health_cards) },
                            { label: 'Fees Collected', value: `৳${Number(employeeReport.summary.total_fee_amount).toLocaleString()}` },
                        ].map((item) => (
                            <div key={item.label} className="rounded-xl border border-border/80 bg-card p-3 shadow-2xs print:border-black print:shadow-none">
                                <span className="text-[10px] font-semibold uppercase text-muted-foreground print:text-black">
                                    {item.label}
                                </span>
                                <p className="mt-0.5 text-lg font-bold text-foreground print:text-black sm:text-xl">
                                    {item.value}
                                </p>
                            </div>
                        ))}
                    </div>
                )}

                {(activeTab === 'referral' || activeTab === 'followup') && (
                    <div className="screen-only flex flex-wrap items-center gap-2">
                        <select
                            value={statusFilter}
                            onChange={(event) => {
                                const next = event.target.value;
                                setStatusFilter(next);
                                applyFilter(activeTab, startDate, endDate, branchId, userId, next, followupType);
                            }}
                            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-medium"
                        >
                            <option value="all">সব স্ট্যাটাস</option>
                            {activeTab === 'referral' ? <option value="pending">অপেক্ষমাণ</option> : null}
                            <option value="went">গিয়েছে</option>
                            <option value="did_not_go">যায়নি</option>
                        </select>
                        {activeTab === 'followup' ? (
                            <select
                                value={followupType}
                                onChange={(event) => {
                                    const next = event.target.value;
                                    setFollowupType(next);
                                    applyFilter(activeTab, startDate, endDate, branchId, userId, statusFilter, next);
                                }}
                                className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-medium"
                            >
                                <option value="all">সব টাইপ</option>
                                <option value="referred">Referred Follow Up</option>
                                <option value="custom">Custom Follow Up</option>
                            </select>
                        ) : null}
                    </div>
                )}

                {activeTab === 'referral' && referralReport && (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {[
                            { label: 'মোট রেফার', value: String(referralReport.summary.total) },
                            { label: 'গিয়েছে', value: String(referralReport.summary.went) },
                            { label: 'অপেক্ষমাণ', value: String(referralReport.summary.pending) },
                            { label: 'যায়নি', value: String(referralReport.summary.did_not_go) },
                        ].map((item) => (
                            <div key={item.label} className="rounded-xl border border-border/80 bg-card p-3 shadow-2xs print:border-black print:shadow-none">
                                <span className="text-[10px] font-semibold uppercase text-muted-foreground print:text-black">
                                    {item.label}
                                </span>
                                <p className="mt-0.5 text-lg font-bold text-foreground print:text-black sm:text-xl">
                                    {item.value}
                                </p>
                            </div>
                        ))}
                    </div>
                )}

                {activeTab === 'followup' && followUpReport && (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                        {[
                            { label: 'মোট ফলোআপ', value: String(followUpReport.summary.total) },
                            { label: 'Referred', value: String(followUpReport.summary.referred) },
                            { label: 'Custom', value: String(followUpReport.summary.custom) },
                            { label: 'গিয়েছে', value: String(followUpReport.summary.went) },
                            { label: 'যায়নি', value: String(followUpReport.summary.did_not_go) },
                        ].map((item) => (
                            <div key={item.label} className="rounded-xl border border-border/80 bg-card p-3 shadow-2xs print:border-black print:shadow-none">
                                <span className="text-[10px] font-semibold uppercase text-muted-foreground print:text-black">
                                    {item.label}
                                </span>
                                <p className="mt-0.5 text-lg font-bold text-foreground print:text-black sm:text-xl">
                                    {item.value}
                                </p>
                            </div>
                        ))}
                    </div>
                )}

                {activeTab !== 'employee' && activeTab !== 'illness' && activeTab !== 'referral' && activeTab !== 'followup' && (
                <div className="screen-only grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-3 rounded-xl border border-border/80 bg-card shadow-2xs">
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                            Field Sessions
                        </span>
                        <p className="text-lg sm:text-xl font-bold text-foreground mt-0.5">
                            {summary.total_activities}
                        </p>
                    </div>

                    <div className="p-3 rounded-xl border border-border/80 bg-card shadow-2xs">
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                            Households Visited
                        </span>
                        <p className="text-lg sm:text-xl font-bold text-blue-600 dark:text-blue-400 mt-0.5">
                            {summary.total_households_visited}
                        </p>
                    </div>

                    <div className="p-3 rounded-xl border border-border/80 bg-card shadow-2xs">
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                            Total Fees Collected
                        </span>
                        <p className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                            ৳{summary.total_fee_amount.toLocaleString()}
                        </p>
                    </div>

                    <div className="p-3 rounded-xl border border-border/80 bg-card shadow-2xs">
                        <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                            Diabetes Tests
                        </span>
                        <p className="text-lg sm:text-xl font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                            {summary.total_diabetes_tests}
                        </p>
                    </div>
                </div>
                )}

                {/* REPORT TABLES BASED ON ACTIVE TAB */}
                <div className="rounded-2xl border border-border/80 bg-card shadow-2xs overflow-hidden print:border-none print:shadow-none print:rounded-none">
                    {/* 1. ACTIVITIES SUMMARY REPORT TABLE */}
                    {activeTab === 'activities' && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs print:text-[8.5pt]">
                                <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                    <tr>
                                        <th className="px-3 py-2.5">#</th>
                                        <th className="px-3 py-2.5">Date</th>
                                        <th className="px-3 py-2.5">Branch</th>
                                        <th className="px-3 py-2.5">Activity Type</th>
                                        <th className="px-3 py-2.5">Samity / Location</th>
                                        <th className="px-3 py-2.5 text-right">Beneficiaries</th>
                                        <th className="px-3 py-2.5">Assigned Officer</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border print:divide-black">
                                    {activities.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="p-8 text-center text-muted-foreground">
                                                No activity records found for the selected criteria.
                                            </td>
                                        </tr>
                                    ) : (
                                        activities.map((act, idx) => {
                                            const data = act.form_data || {};
                                            const attendees = data.attendees_count || data.patients_served || data.members_visited || (Array.isArray(data.patients) ? data.patients.length : '—');
                                            return (
                                                <tr key={act.id} className="hover:bg-muted/15 transition-colors">
                                                    <td className="px-3 py-2 font-bold text-muted-foreground">{idx + 1}</td>
                                                    <td className="px-3 py-2 font-medium text-foreground whitespace-nowrap">{formatDate(act.activity_date)}</td>
                                                    <td className="px-3 py-2 text-foreground">{act.branch?.name || '—'}</td>
                                                    <td className="px-3 py-2 font-bold text-foreground">
                                                        {act.task_subtype?.name || act.task_type?.name || '—'}
                                                    </td>
                                                    <td className="px-3 py-2 text-foreground">{(data.samity_name as string) || act.samity?.name || data.village || '—'}</td>
                                                    <td className="px-3 py-2 text-right font-black text-emerald-600 dark:text-emerald-400 print:text-black">
                                                        {attendees}
                                                    </td>
                                                    <td className="px-3 py-2 text-foreground">
                                                        <span className="font-semibold">{act.user?.name || '—'}</span>
                                                        {act.user?.employee_code && (
                                                            <span className="ml-1 text-[10px] text-muted-foreground font-mono">({act.user.employee_code})</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* 2. HOUSEHOLD VISITS DETAILED REPORT TABLE */}
                    {activeTab === 'households' && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs print:text-[8.5pt]">
                                <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                    <tr>
                                        <th className="px-2.5 py-2.5">#</th>
                                        <th className="px-2.5 py-2.5">Date</th>
                                        <th className="px-2.5 py-2.5">Branch & Samity</th>
                                        <th className="px-2.5 py-2.5">Village</th>
                                        <th className="px-2.5 py-2.5">Head of Household</th>
                                        <th className="px-2.5 py-2.5 text-center">Members</th>
                                        <th className="px-2.5 py-2.5">Maternal Care</th>
                                        <th className="px-2.5 py-2.5">Nutrition</th>
                                        <th className="px-2.5 py-2.5">Disability</th>
                                        <th className="px-2.5 py-2.5">Chronic Illness</th>
                                        <th className="px-2.5 py-2.5">Officer</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border print:divide-black">
                                    {householdRecords.length === 0 ? (
                                        <tr>
                                            <td colSpan={11} className="p-8 text-center text-muted-foreground">
                                                No household visit records found for the selected criteria.
                                            </td>
                                        </tr>
                                    ) : (
                                        householdRecords.map((h, idx) => {
                                            const activeDiseases = Object.entries(h.elderly_diseases || {})
                                                .filter(([_, s]) => s.affected)
                                                .map(([name]) => name);

                                            return (
                                                <tr key={idx} className="hover:bg-muted/15 transition-colors">
                                                    <td className="px-2.5 py-2 font-bold text-muted-foreground">{idx + 1}</td>
                                                    <td className="px-2.5 py-2 font-medium text-foreground whitespace-nowrap">{formatDate(h.date)}</td>
                                                    <td className="px-2.5 py-2">
                                                        <div className="font-bold text-foreground">{h.branch_name}</div>
                                                        <div className="text-[10px] text-muted-foreground">{h.samity_name}</div>
                                                    </td>
                                                    <td className="px-2.5 py-2 text-foreground">{h.village}</td>
                                                    <td className="px-2.5 py-2">
                                                        <div className="font-bold text-foreground">{h.household_head}</div>
                                                        {h.phone !== '—' && (
                                                            <div className="text-[10px] text-muted-foreground font-mono">{h.phone}</div>
                                                        )}
                                                    </td>
                                                    <td className="px-2.5 py-2 text-center font-bold text-foreground">{h.member_count}</td>
                                                    <td className="px-2.5 py-2">
                                                        {h.has_pregnant ? 'Pregnant' : h.has_postnatal ? 'Postnatal' : '—'}
                                                    </td>
                                                    <td className="px-2.5 py-2">
                                                        {h.child_nutrition_issue ? 'Issue Flagged' : 'Normal'}
                                                    </td>
                                                    <td className="px-2.5 py-2">
                                                        {h.has_disability ? `Yes (${h.disability_gender})` : '—'}
                                                    </td>
                                                    <td className="px-2.5 py-2">
                                                        {activeDiseases.length > 0 ? activeDiseases.join(', ') : '—'}
                                                    </td>
                                                    <td className="px-2.5 py-2 font-medium text-foreground">{h.officer_name}</td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* 3. FEE COLLECTIONS & DIABETES REGISTER TABLE */}
                    {activeTab === 'fee_collections' && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs print:text-[8.5pt]">
                                <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                    <tr>
                                        <th className="px-3 py-2.5">#</th>
                                        <th className="px-3 py-2.5">Date</th>
                                        <th className="px-3 py-2.5">Branch</th>
                                        <th className="px-3 py-2.5">Beneficiary Name</th>
                                        <th className="px-3 py-2.5">Type & Age</th>
                                        <th className="px-3 py-2.5">Location</th>
                                        <th className="px-3 py-2.5">Fee Category</th>
                                        <th className="px-3 py-2.5">Diabetes Reading</th>
                                        <th className="px-3 py-2.5 text-right">Amount (BDT)</th>
                                        <th className="px-3 py-2.5">Officer</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border print:divide-black">
                                    {feeCollections.length === 0 ? (
                                        <tr>
                                            <td colSpan={10} className="p-8 text-center text-muted-foreground">
                                                No fee collection records found for the selected criteria.
                                            </td>
                                        </tr>
                                    ) : (
                                        feeCollections.map((f, idx) => (
                                            <tr key={f.id} className="hover:bg-muted/15 transition-colors">
                                                <td className="px-3 py-2 font-bold text-muted-foreground">{idx + 1}</td>
                                                <td className="px-3 py-2 font-medium text-foreground whitespace-nowrap">{formatDate(f.collection_date)}</td>
                                                <td className="px-3 py-2 text-foreground">{f.branch?.name || '—'}</td>
                                                <td className="px-3 py-2 font-bold text-foreground">
                                                    {f.beneficiary_name}
                                                    {f.phone && (
                                                        <div className="text-[10px] text-muted-foreground font-mono">{f.phone}</div>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2 text-foreground">
                                                    <div>{f.beneficiary_type}</div>
                                                    {f.age && <div className="text-[10px] text-muted-foreground">{f.age} yrs</div>}
                                                </td>
                                                <td className="px-3 py-2 text-foreground">{f.location_info || '—'}</td>
                                                <td className="px-3 py-2 font-semibold text-foreground">{f.collection_type}</td>
                                                <td className="px-3 py-2">
                                                    {f.diabetes_reading ? `${f.diabetes_reading} mmol/L` : '—'}
                                                </td>
                                                <td className="px-3 py-2 text-right font-black text-emerald-600 dark:text-emerald-400 print:text-black">
                                                    ৳{Number(f.amount).toFixed(2)}
                                                </td>
                                                <td className="px-3 py-2 text-foreground font-medium">{f.user?.name || '—'}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                                {feeCollections.length > 0 && (
                                    <tfoot className="border-t-2 border-black bg-muted/60 font-bold print:bg-gray-100 text-foreground">
                                        <tr>
                                            <td colSpan={8} className="px-3 py-2.5 text-right font-bold text-sm print:text-[9pt]">
                                                Grand Total Fees Collected:
                                            </td>
                                            <td className="px-3 py-2.5 text-right font-black text-sm print:text-[9pt] text-emerald-600 dark:text-emerald-400 print:text-black">
                                                ৳{summary.total_fee_amount.toFixed(2)}
                                            </td>
                                            <td></td>
                                        </tr>
                                    </tfoot>
                                )}
                            </table>
                        </div>
                    )}

                    {/* 4. CLINIC PATIENTS REGISTER TABLE */}
                    {activeTab === 'patients' && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs print:text-[8.5pt]">
                                <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                    <tr>
                                        <th className="px-3 py-2.5">#</th>
                                        <th className="px-3 py-2.5">Date</th>
                                        <th className="px-3 py-2.5">Branch</th>
                                        <th className="px-3 py-2.5">Clinic Type</th>
                                        <th className="px-3 py-2.5">Patient Name</th>
                                        <th className="px-3 py-2.5 text-center">Age & Gender</th>
                                        <th className="px-3 py-2.5">Health Card</th>
                                        <th className="px-3 py-2.5">Diagnosis / Illness</th>
                                        <th className="px-3 py-2.5">Advice & Treatment</th>
                                        <th className="px-3 py-2.5">Officer</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border print:divide-black">
                                    {patientRecords.length === 0 ? (
                                        <tr>
                                            <td colSpan={10} className="p-8 text-center text-muted-foreground">
                                                No clinical consultation records found for the selected criteria.
                                            </td>
                                        </tr>
                                    ) : (
                                        patientRecords.map((p, idx) => (
                                            <tr key={idx} className="hover:bg-muted/15 transition-colors">
                                                <td className="px-3 py-2 font-bold text-muted-foreground">{idx + 1}</td>
                                                <td className="px-3 py-2 font-medium text-foreground whitespace-nowrap">{formatDate(p.date)}</td>
                                                <td className="px-3 py-2 text-foreground">{p.branch_name}</td>
                                                <td className="px-3 py-2 font-bold text-foreground">{p.clinic_type}</td>
                                                <td className="px-3 py-2 font-bold text-foreground">
                                                    {p.patient_name}
                                                    <div className="text-[10px] text-muted-foreground font-normal">{p.patient_type}</div>
                                                </td>
                                                <td className="px-3 py-2 text-center text-foreground">{p.patient_age} yrs ({p.patient_gender})</td>
                                                <td className="px-3 py-2">
                                                    {p.has_card ? 'Yes' : 'No'}
                                                </td>
                                                <td className="px-3 py-2 font-medium text-foreground">{p.disease}</td>
                                                <td className="px-3 py-2 text-foreground">{p.advice}</td>
                                                <td className="px-3 py-2 font-medium text-foreground">{p.officer_name}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* 5. BRANCH PERFORMANCE MATRIX TABLE */}
                    {activeTab === 'branches' && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs print:text-[8.5pt]">
                                <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                    <tr>
                                        <th className="px-3 py-2.5">#</th>
                                        <th className="px-3 py-2.5">Branch Name</th>
                                        <th className="px-3 py-2.5">Code</th>
                                        <th className="px-3 py-2.5 text-center">Activities Count</th>
                                        <th className="px-3 py-2.5 text-center">Beneficiaries</th>
                                        <th className="px-3 py-2.5 text-center">Households Visited</th>
                                        <th className="px-3 py-2.5 text-center">Diabetes Tests</th>
                                        <th className="px-3 py-2.5 text-right">Total Fees (BDT)</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border print:divide-black">
                                    {branchMatrix.length === 0 ? (
                                        <tr>
                                            <td colSpan={8} className="p-8 text-center text-muted-foreground">
                                                No branch matrix data available.
                                            </td>
                                        </tr>
                                    ) : (
                                        branchMatrix.map((b, idx) => (
                                            <tr key={b.branch_id} className="hover:bg-muted/15 transition-colors">
                                                <td className="px-3 py-2 font-bold text-muted-foreground">{idx + 1}</td>
                                                <td className="px-3 py-2 font-bold text-foreground">{b.name}</td>
                                                <td className="px-3 py-2 text-muted-foreground font-mono">{b.code}</td>
                                                <td className="px-3 py-2 text-center font-bold text-foreground">{b.activities_count}</td>
                                                <td className="px-3 py-2 text-center font-bold text-foreground">{b.beneficiaries_count}</td>
                                                <td className="px-3 py-2 text-center font-bold text-foreground">{b.households_visited}</td>
                                                <td className="px-3 py-2 text-center font-bold text-foreground">{b.diabetes_tests_count}</td>
                                                <td className="px-3 py-2 text-right font-black text-emerald-600 dark:text-emerald-400 print:text-black">
                                                    ৳{Number(b.total_fee_collected).toFixed(2)}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* 6. OFFICER PERFORMANCE MATRIX TABLE (USER-WISE BREAKDOWN) */}
                    {activeTab === 'officers' && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs print:text-[8.5pt]">
                                <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                    <tr>
                                        <th className="px-3 py-2.5">#</th>
                                        <th className="px-3 py-2.5">Officer Name</th>
                                        <th className="px-3 py-2.5">Branch</th>
                                        <th className="px-3 py-2.5 text-center">Activities Count</th>
                                        <th className="px-3 py-2.5 text-center">Beneficiaries</th>
                                        <th className="px-3 py-2.5 text-center">Households</th>
                                        <th className="px-3 py-2.5 text-right">Total Fees (BDT)</th>
                                        <th className="screen-only px-3 py-2.5 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border print:divide-black">
                                    {officerMatrix.length === 0 ? (
                                        <tr>
                                            <td colSpan={8} className="p-8 text-center text-muted-foreground">
                                                No officer performance data available for this range.
                                            </td>
                                        </tr>
                                    ) : (
                                        officerMatrix.map((o, idx) => (
                                            <tr key={o.user_id} className="hover:bg-muted/15 transition-colors">
                                                <td className="px-3 py-2 font-bold text-muted-foreground">{idx + 1}</td>
                                                <td className="px-3 py-2">
                                                    <div className="font-bold text-foreground">{o.name}</div>
                                                    {o.employee_code !== '—' && (
                                                        <div className="text-[10px] font-mono text-muted-foreground">
                                                            {o.employee_code}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2 text-foreground">{o.branch_name}</td>
                                                <td className="px-3 py-2 text-center font-bold text-foreground">
                                                    {o.activities_count}
                                                </td>
                                                <td className="px-3 py-2 text-center font-bold text-foreground">
                                                    {o.beneficiaries_count}
                                                </td>
                                                <td className="px-3 py-2 text-center font-bold text-foreground">
                                                    {o.households_visited}
                                                </td>
                                                <td className="px-3 py-2 text-right font-black text-emerald-600 dark:text-emerald-400 print:text-black">
                                                    ৳{Number(o.total_fee_collected).toFixed(2)}
                                                </td>
                                                <td className="screen-only px-3 py-2 text-right">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => {
                                                            setUserId(String(o.user_id));
                                                            applyFilter('activities', startDate, endDate, branchId, String(o.user_id));
                                                        }}
                                                        className="h-7 px-2 text-[11px] font-semibold"
                                                    >
                                                        Filter Logs
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab === 'employee' && (
                        <div className="space-y-4 p-3 print:p-0">
                            {!employeeReport?.employee ? (
                                <div className="screen-only rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                                    Select an employee and a date range to see how many submissions they made and what work they completed.
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-2 gap-2 border border-border p-3 text-xs print:border-black print:text-[9pt] sm:grid-cols-4">
                                        <div>
                                            <div className="text-[10px] font-semibold uppercase text-muted-foreground print:text-black">Employee</div>
                                            <div className="font-bold text-foreground print:text-black">{employeeReport.employee.name}</div>
                                        </div>
                                        <div>
                                            <div className="text-[10px] font-semibold uppercase text-muted-foreground print:text-black">Employee Code</div>
                                            <div className="font-mono font-bold text-foreground print:text-black">{employeeReport.employee.employee_code}</div>
                                        </div>
                                        <div>
                                            <div className="text-[10px] font-semibold uppercase text-muted-foreground print:text-black">Designation</div>
                                            <div className="font-bold text-foreground print:text-black">{employeeReport.employee.designation}</div>
                                        </div>
                                        <div>
                                            <div className="text-[10px] font-semibold uppercase text-muted-foreground print:text-black">Branch</div>
                                            <div className="font-bold text-foreground print:text-black">{employeeReport.employee.branch_name}</div>
                                        </div>
                                    </div>

                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-xs print:text-[8.5pt]">
                                            <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                                <tr>
                                                    <th className="px-3 py-2.5">Work Type</th>
                                                    <th className="px-3 py-2.5">Source</th>
                                                    <th className="px-3 py-2.5 text-right">Submissions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border print:divide-black">
                                                {employeeReport.by_type.length === 0 ? (
                                                    <tr>
                                                        <td colSpan={3} className="p-6 text-center text-muted-foreground">
                                                            No work in this date range.
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    employeeReport.by_type.map((item) => (
                                                        <tr key={`${item.source}-${item.work_type}`}>
                                                            <td className="px-3 py-2 font-bold text-foreground">{item.work_type}</td>
                                                            <td className="px-3 py-2 text-foreground">{item.source}</td>
                                                            <td className="px-3 py-2 text-right font-bold text-foreground">{item.count}</td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>

                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-xs print:text-[8.5pt]">
                                            <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                                <tr>
                                                    <th className="px-3 py-2.5">#</th>
                                                    <th className="px-3 py-2.5">Date</th>
                                                    <th className="px-3 py-2.5">Work Type</th>
                                                    <th className="px-3 py-2.5">Location</th>
                                                    <th className="px-3 py-2.5">Quantity</th>
                                                    <th className="px-3 py-2.5 text-right">Fee</th>
                                                    <th className="px-3 py-2.5">Description</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border print:divide-black">
                                                {employeeReport.submissions.length === 0 ? (
                                                    <tr>
                                                        <td colSpan={7} className="p-8 text-center text-muted-foreground">
                                                            No submissions found for this employee in the selected date range.
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    employeeReport.submissions.map((row, idx) => (
                                                        <tr key={`${row.date}-${row.source}-${idx}`} className="hover:bg-muted/15">
                                                            <td className="px-3 py-2 font-bold text-muted-foreground">{idx + 1}</td>
                                                            <td className="px-3 py-2 whitespace-nowrap">{formatDate(row.date)}</td>
                                                            <td className="px-3 py-2">
                                                                <div className="font-bold text-foreground">{row.work_type}</div>
                                                                <div className="text-[10px] text-muted-foreground print:text-black">{row.source}</div>
                                                            </td>
                                                            <td className="px-3 py-2 text-foreground">{row.location}</td>
                                                            <td className="px-3 py-2 text-foreground">{row.quantity}</td>
                                                            <td className="px-3 py-2 text-right font-bold text-foreground">
                                                                {row.fee === null ? '—' : `৳${Number(row.fee).toFixed(2)}`}
                                                            </td>
                                                            <td className="px-3 py-2 max-w-xs text-foreground">{row.description}</td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {activeTab === 'illness' && illnessReport && (
                        <div className="space-y-3 p-3 print:space-y-3 print:p-0">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <p className="max-w-3xl text-[11px] text-muted-foreground print:text-black">
                                    মোট সংখ্যায় ক্লিক করলে যাদের সেবা বা চিকিৎসা দেওয়া হয়েছে তাদের নাম দেখা যাবে। খানা পরিদর্শনে খানা প্রধানের নাম আসে। ক্লিনিক ও ডায়াবেটিস পরীক্ষায় রোগীর নাম আসে।
                                </p>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-8 shrink-0 rounded-lg text-[11px] font-semibold print:hidden"
                                    onClick={() => {
                                        const nextOpen = !illnessRowsAllOpen(illnessReport, openIllnessRows);
                                        const next: Record<string, boolean> = {};
                                        if (nextOpen) {
                                            ILLNESS_POINTS.forEach((point) => {
                                                if (illnessReport.summary[point.key] > 0) {
                                                    next[point.key] = true;
                                                }
                                            });
                                            illnessReport.static_diseases.forEach((item) => {
                                                if (item.patients > 0) {
                                                    next[`static:${item.disease}`] = true;
                                                }
                                            });
                                        }
                                        setOpenIllnessRows(next);
                                    }}
                                >
                                    {illnessRowsAllOpen(illnessReport, openIllnessRows) ? 'বিবরণ লুকান' : 'সব বিবরণ দেখুন'}
                                </Button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs print:text-[10pt]">
                                    <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                        <tr>
                                            <th className="px-3 py-2.5">বিষয়</th>
                                            <th className="px-3 py-2.5">একক</th>
                                            <th className="px-3 py-2.5 text-right">মোট</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border print:divide-black">
                                        {ILLNESS_POINTS.map((point) => (
                                            <IllnessMetricRows
                                                key={point.key}
                                                rowKey={point.key}
                                                label={point.label}
                                                unit={point.unit}
                                                total={illnessReport.summary[point.key]}
                                                recipients={illnessReport.breakdown[point.key] ?? []}
                                                open={Boolean(openIllnessRows[point.key])}
                                                onToggle={() =>
                                                    setOpenIllnessRows((current) => ({
                                                        ...current,
                                                        [point.key]: !current[point.key],
                                                    }))
                                                }
                                            />
                                        ))}
                                        {illnessReport.static_diseases.map((item) => (
                                            <IllnessMetricRows
                                                key={`static:${item.disease}`}
                                                rowKey={`static:${item.disease}`}
                                                label={`স্ট্যাটিক ক্লিনিক — ${item.disease}`}
                                                unit="জন"
                                                total={item.patients}
                                                recipients={item.recipients ?? []}
                                                open={Boolean(openIllnessRows[`static:${item.disease}`])}
                                                onToggle={() =>
                                                    setOpenIllnessRows((current) => ({
                                                        ...current,
                                                        [`static:${item.disease}`]: !current[`static:${item.disease}`],
                                                    }))
                                                }
                                            />
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}


                    {activeTab === 'referral' && referralReport && (
                        <div className="space-y-4 p-3 print:space-y-3 print:p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs print:text-[8.5pt]">
                                    <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                        <tr>
                                            <th className="px-3 py-2.5">Name</th>
                                            <th className="px-3 py-2.5">Code</th>
                                            <th className="px-3 py-2.5">Designation</th>
                                            <th className="px-3 py-2.5">Branch</th>
                                            <th className="px-3 py-2.5 text-right">রেফার</th>
                                            <th className="px-3 py-2.5 text-right">গিয়েছে</th>
                                            <th className="px-3 py-2.5 text-right">অপেক্ষমাণ</th>
                                            <th className="px-3 py-2.5 text-right">যায়নি</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border print:divide-black">
                                        {referralReport.employees.length === 0 ? (
                                            <tr>
                                                <td colSpan={8} className="p-6 text-center text-muted-foreground">No referrals in this range.</td>
                                            </tr>
                                        ) : (
                                            referralReport.employees.map((row) => (
                                                <tr key={row.user_id}>
                                                    <td className="px-3 py-2 font-bold text-foreground">{row.name}</td>
                                                    <td className="px-3 py-2">{row.employee_code}</td>
                                                    <td className="px-3 py-2">{row.designation}</td>
                                                    <td className="px-3 py-2">{row.branch_name}</td>
                                                    <td className="px-3 py-2 text-right font-bold">{row.referred_count}</td>
                                                    <td className="px-3 py-2 text-right">{row.went_count}</td>
                                                    <td className="px-3 py-2 text-right">{row.pending_count}</td>
                                                    <td className="px-3 py-2 text-right">{row.did_not_go_count}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs print:text-[8.5pt]">
                                    <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                        <tr>
                                            <th className="px-3 py-2.5">তারিখ</th>
                                            <th className="px-3 py-2.5">সদস্য</th>
                                            <th className="px-3 py-2.5">কোড</th>
                                            <th className="px-3 py-2.5">ফোন</th>
                                            <th className="px-3 py-2.5">গ্রাম / সমিতি</th>
                                            <th className="px-3 py-2.5">কারণ</th>
                                            <th className="px-3 py-2.5">স্ট্যাটাস</th>
                                            <th className="px-3 py-2.5">ওষুধ</th>
                                            <th className="px-3 py-2.5">চিকিৎসা</th>
                                            <th className="px-3 py-2.5">রেফার করেছেন</th>
                                            <th className="px-3 py-2.5">শাখা</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border print:divide-black">
                                        {referralReport.members.length === 0 ? (
                                            <tr>
                                                <td colSpan={11} className="p-6 text-center text-muted-foreground">No referred members in this range.</td>
                                            </tr>
                                        ) : (
                                            referralReport.members.map((row) => (
                                                <tr key={row.id}>
                                                    <td className="px-3 py-2 whitespace-nowrap">{formatDate(row.referral_date)}</td>
                                                    <td className="px-3 py-2 font-bold text-foreground">{row.member_name}</td>
                                                    <td className="px-3 py-2">{row.member_code}</td>
                                                    <td className="px-3 py-2">{row.phone}</td>
                                                    <td className="px-3 py-2">{row.village_or_samity}</td>
                                                    <td className="px-3 py-2">{row.reason}</td>
                                                    <td className="px-3 py-2">{REFERRAL_STATUS_LABELS[row.status] || row.status}</td>
                                                    <td className="px-3 py-2">{row.medicines}</td>
                                                    <td className="px-3 py-2">{row.treatment}</td>
                                                    <td className="px-3 py-2">{row.employee_name}</td>
                                                    <td className="px-3 py-2">{row.branch_name}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'health_camps' && (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs print:text-[8.5pt]">
                                <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                    <tr>
                                        <th className="px-3 py-2.5">#</th>
                                        <th className="px-3 py-2.5">Date</th>
                                        <th className="px-3 py-2.5">Branch</th>
                                        <th className="px-3 py-2.5">Camp Name</th>
                                        <th className="px-3 py-2.5">Location</th>
                                        <th className="px-3 py-2.5">Patients</th>
                                        <th className="px-3 py-2.5">Members</th>
                                        <th className="px-3 py-2.5">Disabled</th>
                                        <th className="px-3 py-2.5">Card Updated</th>
                                        <th className="px-3 py-2.5">Fee (৳)</th>
                                        <th className="px-3 py-2.5">Officer</th>
                                        <th className="px-3 py-2.5 screen-only text-right">Details</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/60 print:divide-black/20">
                                    {healthCamps.length === 0 ? (
                                        <tr>
                                            <td colSpan={12} className="px-4 py-8 text-center text-muted-foreground">
                                                No submitted health camps found for the selected filter.
                                            </td>
                                        </tr>
                                    ) : (
                                        healthCamps.map((camp, idx) => {
                                            const sd = (camp.service_data || {}) as Record<string, unknown>;
                                            return (
                                                <tr key={camp.id} className="hover:bg-muted/20">
                                                    <td className="px-3 py-2">{idx + 1}</td>
                                                    <td className="px-3 py-2 whitespace-nowrap">{formatDate(camp.activity_date)}</td>
                                                    <td className="px-3 py-2 whitespace-nowrap">{camp.branch?.name || '—'}</td>
                                                    <td className="px-3 py-2 font-semibold">{String(sd.camp_name || 'Health Camp')}</td>
                                                    <td className="px-3 py-2">{String(sd.location || '—')}</td>
                                                    <td className="px-3 py-2 font-semibold">{Number(sd.patients_served ?? 0)}</td>
                                                    <td className="px-3 py-2">{Number(sd.member_count ?? 0)}</td>
                                                    <td className="px-3 py-2">{Number(sd.disability_count ?? 0)}</td>
                                                    <td className="px-3 py-2">{Number(sd.card_updated_count ?? 0)}</td>
                                                    <td className="px-3 py-2 font-semibold">৳{Number(sd.total_fee_collected ?? 0).toLocaleString()}</td>
                                                    <td className="px-3 py-2 whitespace-nowrap">{camp.entered_by?.name || '—'}</td>
                                                    <td className="px-3 py-2 screen-only text-right">
                                                        <Link
                                                            href={`/health-camps/${camp.id}`}
                                                            className="text-amber-600 hover:underline font-semibold"
                                                        >
                                                            View ছক-১
                                                        </Link>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab === 'followup' && followUpReport && (
                        <div className="space-y-3 p-3 print:space-y-3 print:p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs print:text-[8.5pt]">
                                    <thead className="border-b bg-muted/40 text-[11px] font-bold text-muted-foreground print:bg-gray-100 print:text-black">
                                        <tr>
                                            <th className="px-3 py-2.5">তারিখ</th>
                                            <th className="px-3 py-2.5">টাইপ</th>
                                            <th className="px-3 py-2.5">সদস্য</th>
                                            <th className="px-3 py-2.5">ফলাফল</th>
                                            <th className="px-3 py-2.5">আগের চিকিৎসা</th>
                                            <th className="px-3 py-2.5">ওষুধ</th>
                                            <th className="px-3 py-2.5">চিকিৎসা</th>
                                            <th className="px-3 py-2.5">কর্মী</th>
                                            <th className="px-3 py-2.5">শাখা</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border print:divide-black">
                                        {followUpReport.rows.length === 0 ? (
                                            <tr>
                                                <td colSpan={9} className="p-6 text-center text-muted-foreground">No follow-ups in this range.</td>
                                            </tr>
                                        ) : (
                                            followUpReport.rows.map((row) => (
                                                <tr key={row.id}>
                                                    <td className="px-3 py-2 whitespace-nowrap">{formatDate(row.follow_up_date)}</td>
                                                    <td className="px-3 py-2 font-semibold">{FOLLOW_UP_TYPE_LABELS[row.type] || row.type}</td>
                                                    <td className="px-3 py-2">
                                                        <div className="font-bold text-foreground">{row.member_name}</div>
                                                        <div className="text-[10px] text-muted-foreground print:text-black">{[row.phone, row.village_or_samity].filter((value) => value && value !== '—').join(' · ')}</div>
                                                    </td>
                                                    <td className="px-3 py-2">{REFERRAL_STATUS_LABELS[row.outcome] || row.outcome}</td>
                                                    <td className="px-3 py-2">{row.previous_treatment}</td>
                                                    <td className="px-3 py-2">{row.medicines}</td>
                                                    <td className="px-3 py-2">{row.treatment}</td>
                                                    <td className="px-3 py-2">{row.employee_name}</td>
                                                    <td className="px-3 py-2">{row.branch_name}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>

                {/* OFFICIAL WORD DOCUMENT / INSTITUTIONAL 4-COLUMN SIGNATURE FOOTER */}
                <div className="print-signature hidden grid-cols-4 gap-6 pt-16 text-center text-[9pt] border-t-2 border-black mt-12 text-black">
                    <div>
                        <div className="border-t border-black pt-1 font-bold">Field Paramedic / Worker</div>
                        <div className="text-[8pt] text-gray-600">Signature & Date</div>
                    </div>
                    <div>
                        <div className="border-t border-black pt-1 font-bold">Field Supervisor</div>
                        <div className="text-[8pt] text-gray-600">Verification & Date</div>
                    </div>
                    <div>
                        <div className="border-t border-black pt-1 font-bold">Branch Manager</div>
                        <div className="text-[8pt] text-gray-600">Seal & Signature</div>
                    </div>
                    <div>
                        <div className="border-t border-black pt-1 font-bold">Director (Health Operations)</div>
                        <div className="text-[8pt] text-gray-600">Approval & Seal</div>
                    </div>
                </div>
            </div>
            </div>
        </>
    );
}
