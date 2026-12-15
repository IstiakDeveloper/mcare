import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Building2,
    Calendar,
    CheckCircle2,
    Play,
    Save,
    Send,
    Tent,
} from 'lucide-react';
import {
    HealthCampPatientRepeater,
} from '@/components/health-camp-patient-repeater';
import InputError from '@/components/input-error';
import { PhotoAttachmentField } from '@/components/photo-attachment-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { dashboard } from '@/routes';
import type {
    BranchOption,
    FormSchema,
    HealthCamp,
    HealthCampPatient,
} from '@/types/mcare';

type Props = {
    schema: FormSchema;
    branches: BranchOption[];
    selectedBranchId: number | null;
    today: string;
    camp?: HealthCamp;
    activeDraft?: HealthCamp | null;
};

export default function HealthCampForm({
    branches,
    selectedBranchId,
    today,
    camp,
    activeDraft,
}: Props) {
    const isEditing = Boolean(camp?.id);
    const existingData = (camp?.service_data ?? {}) as Record<string, unknown>;

    const form = useForm<{
        activity_date: string;
        branch_id: string;
        status: 'draft' | 'submitted';
        service_data: {
            camp_name: string;
            location: string;
            services_provided: string;
            notes: string;
            patients: HealthCampPatient[];
            attachments: string[];
        };
    }>({
        activity_date: camp?.activity_date || today,
        branch_id: camp?.branch_id
            ? String(camp.branch_id)
            : selectedBranchId
              ? String(selectedBranchId)
              : '',
        status: camp?.status === 'submitted' ? 'submitted' : 'draft',
        service_data: {
            camp_name: String(existingData.camp_name ?? ''),
            location: String(existingData.location ?? ''),
            services_provided: String(existingData.services_provided ?? ''),
            notes: String(existingData.notes ?? ''),
            patients: Array.isArray(existingData.patients)
                ? (existingData.patients as HealthCampPatient[])
                : [],
            attachments: Array.isArray(existingData.attachments)
                ? (existingData.attachments as string[])
                : [],
        },
    });

    const saveCamp = (targetStatus: 'draft' | 'submitted') => {
        const payload = {
            ...form.data,
            status: targetStatus,
        };

        if (isEditing && camp) {
            router.put(`/health-camps/${camp.id}`, payload, {
                preserveScroll: true,
            });
        } else {
            router.post('/health-camps', payload, {
                preserveScroll: true,
            });
        }
    };

    const handlePatientsChange = (nextPatients: HealthCampPatient[]) => {
        form.setData('service_data', {
            ...form.data.service_data,
            patients: nextPatients,
        });

        // Auto-persist ongoing draft camp changes to the database
        if (isEditing && camp && camp.status !== 'submitted') {
            router.put(
                `/health-camps/${camp.id}`,
                {
                    ...form.data,
                    status: 'draft',
                    service_data: {
                        ...form.data.service_data,
                        patients: nextPatients,
                    },
                },
                {
                    preserveScroll: true,
                    preserveState: true,
                },
            );
        }
    };

    const patientsList = form.data.service_data.patients || [];
    const pageErrors = form.errors as Record<string, string>;

    return (
        <>
            <Head
                title={
                    isEditing
                        ? `${form.data.service_data.camp_name || 'Health Camp'} — M Care`
                        : 'New Health Camp — M Care'
                }
            />

            <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:p-6 pb-24 md:pb-8">
                <div>
                    <Link
                        href="/health-camps"
                        className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
                    >
                        <ArrowLeft className="size-4" />
                        Back to Health Camps
                    </Link>

                    <div className="flex flex-wrap items-center justify-between gap-3 mt-1">
                        <div className="flex items-center gap-2.5">
                            <span className="flex size-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <Tent className="size-5" />
                            </span>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                    {isEditing
                                        ? 'চলমান হেলথ ক্যাম্প এন্ট্রি (ছক-১)'
                                        : 'নতুন হেলথ ক্যাম্প তৈরি করুন'}
                                </h1>
                                <p className="text-xs text-muted-foreground">
                                    ক্যাম্প চলাকালীন সেবাগ্রহীতার তথ্য একটি একটি করে যুক্ত করুন এবং ক্যাম্প শেষে চূড়ান্ত সাবমিট করুন
                                </p>
                            </div>
                        </div>

                        {isEditing && (
                            <Badge
                                variant="secondary"
                                className={
                                    camp?.status === 'submitted'
                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                }
                            >
                                {camp?.status === 'submitted'
                                    ? 'Submitted'
                                    : 'Ongoing Draft'}
                            </Badge>
                        )}
                    </div>
                </div>

                {/* Resume Active Draft Banner on Create */}
                {!isEditing && activeDraft && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border-2 border-amber-500/40 bg-amber-500/10 p-4">
                        <div>
                            <p className="text-xs font-bold text-amber-800 dark:text-amber-200">
                                আপনার একটি চলমান (Ongoing) হেলথ ক্যাম্প রয়েছে
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                {String(
                                    activeDraft.service_data?.camp_name ??
                                        'Health Camp',
                                )}{' '}
                                • তারিখ: {activeDraft.activity_date} • যুক্তকৃত
                                সেবাগ্রহীতা:{' '}
                                {Array.isArray(
                                    activeDraft.service_data?.patients,
                                )
                                    ? activeDraft.service_data.patients.length
                                    : 0}{' '}
                                জন
                            </p>
                        </div>
                        <Button
                            asChild
                            size="sm"
                            className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold shrink-0"
                        >
                            <Link href={`/health-camps/${activeDraft.id}/edit`}>
                                <Play className="size-3.5 mr-1.5" />
                                চলমান ক্যাম্পে প্রবেশ করুন
                            </Link>
                        </Button>
                    </div>
                )}

                <form
                    className="space-y-6 rounded-2xl border border-border/80 bg-card p-5 md:p-6 shadow-xs"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (!isEditing) {
                            saveCamp('draft');
                        } else {
                            saveCamp('submitted');
                        }
                    }}
                >
                    {/* Camp Basic Specifications */}
                    <div className="flex items-center justify-between border-b pb-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            ক্যাম্পের সাধারণ তথ্য (Camp Info)
                        </span>
                        <Badge
                            variant="secondary"
                            className="bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px]"
                        >
                            Branch Module
                        </Badge>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="activity_date"
                                className="text-xs font-semibold flex items-center gap-1"
                            >
                                <Calendar className="size-3.5 text-muted-foreground" />
                                ক্যাম্পের তারিখ <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="activity_date"
                                type="date"
                                className="rounded-xl border-border bg-background/50 text-xs shadow-2xs"
                                value={form.data.activity_date}
                                onChange={(e) =>
                                    form.setData('activity_date', e.target.value)
                                }
                            />
                            <InputError message={pageErrors.activity_date} />
                        </div>

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="camp_name"
                                className="text-xs font-semibold"
                            >
                                ক্যাম্পের নাম <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="camp_name"
                                className="rounded-xl border-border bg-background/50 text-xs shadow-2xs"
                                placeholder="যেমন: চক্ষু ও সাধারণ স্বাস্থ্য ক্যাম্প"
                                value={form.data.service_data.camp_name}
                                onChange={(e) =>
                                    form.setData('service_data', {
                                        ...form.data.service_data,
                                        camp_name: e.target.value,
                                    })
                                }
                            />
                            <InputError
                                message={pageErrors['service_data.camp_name']}
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="location"
                                className="text-xs font-semibold"
                            >
                                ক্যাম্পের স্থান / গ্রাম <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="location"
                                className="rounded-xl border-border bg-background/50 text-xs shadow-2xs"
                                placeholder="ক্যাম্পের স্থান বা ভেন্যু"
                                value={form.data.service_data.location}
                                onChange={(e) =>
                                    form.setData('service_data', {
                                        ...form.data.service_data,
                                        location: e.target.value,
                                    })
                                }
                            />
                            <InputError
                                message={pageErrors['service_data.location']}
                            />
                        </div>
                    </div>

                    {branches.length > 0 && (
                        <div className="grid gap-1.5 max-w-sm">
                            <Label
                                htmlFor="branch_id"
                                className="text-xs font-semibold flex items-center gap-1"
                            >
                                <Building2 className="size-3.5 text-muted-foreground" />
                                Branch
                            </Label>
                            <select
                                id="branch_id"
                                className="h-10 w-full rounded-xl border border-input bg-background/50 px-3 text-xs shadow-2xs outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                value={form.data.branch_id}
                                onChange={(e) =>
                                    form.setData('branch_id', e.target.value)
                                }
                            >
                                <option value="">Select branch</option>
                                {branches.map((branch) => (
                                    <option key={branch.id} value={branch.id}>
                                        {branch.name}
                                    </option>
                                ))}
                            </select>
                            <InputError message={pageErrors.branch_id} />
                        </div>
                    )}

                    {/* If not created yet, show Start Camp CTA */}
                    {!isEditing ? (
                        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t">
                            <Button
                                variant="ghost"
                                asChild
                                className="rounded-xl text-xs"
                            >
                                <Link href="/health-camps">Cancel</Link>
                            </Button>
                            <Button
                                type="submit"
                                disabled={form.processing}
                                className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl px-6 font-semibold shadow-xs"
                            >
                                {form.processing ? (
                                    <Spinner className="mr-2" />
                                ) : (
                                    <Play className="size-4 mr-2" />
                                )}
                                ক্যাম্প তৈরি করুন ও সেবাগ্রহীতা যুক্ত করুন
                            </Button>
                        </div>
                    ) : (
                        <>
                            {/* Beneficiary Repeater (ছক-১) */}
                            <div className="border-t pt-5">
                                <HealthCampPatientRepeater
                                    patients={patientsList}
                                    onChange={handlePatientsChange}
                                    disabled={form.processing}
                                />
                                <InputError
                                    message={pageErrors['service_data.patients']}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
                                <div className="grid gap-1.5">
                                    <Label
                                        htmlFor="services_provided"
                                        className="text-xs font-semibold"
                                    >
                                        প্রদত্ত সেবাসমূহ (ঐচ্ছিক সারসংক্ষেপ)
                                    </Label>
                                    <Textarea
                                        id="services_provided"
                                        rows={2}
                                        className="rounded-xl text-xs"
                                        placeholder="যেমন: স্বাস্থ্য পরীক্ষা, রক্তচাপ ও ডায়াবেটিস পরীক্ষা, ওষুধ পরামর্শ"
                                        value={form.data.service_data.services_provided}
                                        onChange={(e) =>
                                            form.setData('service_data', {
                                                ...form.data.service_data,
                                                services_provided: e.target.value,
                                            })
                                        }
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label
                                        htmlFor="notes"
                                        className="text-xs font-semibold"
                                    >
                                        মন্তব্য (Remarks / Notes)
                                    </Label>
                                    <Textarea
                                        id="notes"
                                        rows={2}
                                        className="rounded-xl text-xs"
                                        placeholder="সার্বিক মন্তব্য..."
                                        value={form.data.service_data.notes}
                                        onChange={(e) =>
                                            form.setData('service_data', {
                                                ...form.data.service_data,
                                                notes: e.target.value,
                                            })
                                        }
                                    />
                                </div>
                            </div>

                            <PhotoAttachmentField
                                attachments={form.data.service_data.attachments || []}
                                onChange={(urls) =>
                                    form.setData('service_data', {
                                        ...form.data.service_data,
                                        attachments: urls,
                                    })
                                }
                            />

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t">
                                <Button
                                    variant="ghost"
                                    asChild
                                    className="rounded-xl text-xs"
                                >
                                    <Link href="/health-camps">Cancel</Link>
                                </Button>

                                <div className="flex flex-wrap items-center gap-2.5">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={form.processing}
                                        onClick={() => saveCamp('draft')}
                                        className="rounded-xl text-xs font-semibold border-amber-500/40 text-amber-700 dark:text-amber-300"
                                    >
                                        <Save className="size-3.5 mr-1.5" />
                                        ড্রাফট সেভ করুন
                                    </Button>

                                    <Button
                                        type="submit"
                                        disabled={
                                            form.processing ||
                                            patientsList.length === 0
                                        }
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-6 font-semibold shadow-xs"
                                    >
                                        {form.processing ? (
                                            <Spinner className="mr-2" />
                                        ) : (
                                            <CheckCircle2 className="size-4 mr-2" />
                                        )}
                                        চূড়ান্ত সাবমিট করুন ({patientsList.length} জন)
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </form>
            </div>
        </>
    );
}

HealthCampForm.layout = {
    breadcrumbs: [
        { title: "Today's Task", href: dashboard() },
        { title: 'Health Camps', href: '/health-camps' },
        { title: 'Health Camp Entry', href: '/health-camps/create' },
    ],
};
