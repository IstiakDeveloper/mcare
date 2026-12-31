<?php

namespace App\Http\Controllers;

use App\Models\ActionPlan;
use App\Models\ActionPlanItem;
use App\Models\Branch;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ActionPlanController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->loadMissing(['role', 'branch']);

        $year = $request->integer('year', now()->year);
        $month = max(1, min(12, $request->integer('month', now()->month)));

        if ($user->isAdmin()) {
            $statusFilter = $request->string('status')->toString();
            $branchId = $request->integer('branch_id');
            $search = trim($request->string('search')->toString());

            $plansQuery = ActionPlan::query()
                ->with([
                    'user:id,name,designation,employee_code,signature_path,branch_id',
                    'branch:id,name,branch_code',
                    'approver:id,name,signature_path',
                ])
                ->where('year', $year)
                ->where('month', $month);

            if ($branchId > 0) {
                $plansQuery->where('branch_id', $branchId);
            }

            if ($statusFilter !== '' && $statusFilter !== 'all') {
                $plansQuery->where('status', $statusFilter);
            }

            if ($search !== '') {
                $plansQuery->whereHas('user', function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('employee_code', 'like', "%{$search}%");
                });
            }

            $plans = $plansQuery
                ->orderByRaw("CASE status WHEN 'submitted' THEN 1 WHEN 'rejected' THEN 2 WHEN 'draft' THEN 3 WHEN 'approved' THEN 4 ELSE 5 END")
                ->latest('updated_at')
                ->get()
                ->map(fn (ActionPlan $plan) => $this->serializePlanSummary($plan));

            $allMonthCounts = ActionPlan::query()
                ->where('year', $year)
                ->where('month', $month)
                ->selectRaw('status, count(*) as total')
                ->groupBy('status')
                ->pluck('total', 'status');

            return Inertia::render('action-plans/index', [
                'isAdmin' => true,
                'year' => $year,
                'month' => $month,
                'plans' => $plans,
                'branches' => Branch::query()->active()->orderBy('name')->get(['id', 'name', 'branch_code']),
                'filters' => [
                    'status' => $statusFilter ?: 'all',
                    'branch_id' => $branchId ?: '',
                    'search' => $search,
                ],
                'stats' => [
                    'submitted' => (int) ($allMonthCounts[ActionPlan::STATUS_SUBMITTED] ?? 0),
                    'approved' => (int) ($allMonthCounts[ActionPlan::STATUS_APPROVED] ?? 0),
                    'rejected' => (int) ($allMonthCounts[ActionPlan::STATUS_REJECTED] ?? 0),
                    'draft' => (int) ($allMonthCounts[ActionPlan::STATUS_DRAFT] ?? 0),
                ],
            ]);
        }

        // Employee view
        $plan = ActionPlan::query()
            ->where('user_id', $user->id)
            ->where('year', $year)
            ->where('month', $month)
            ->first();

        if (! $plan && $user->hasSignature()) {
            $plan = ActionPlan::query()->create([
                'user_id' => $user->id,
                'branch_id' => $user->branch_id,
                'year' => $year,
                'month' => $month,
                'status' => ActionPlan::STATUS_DRAFT,
            ]);
        }

        if ($plan) {
            $plan->ensureAllMonthDatesExist();
            $plan->load(['user.branch', 'branch', 'approver', 'items']);
        }

        $historyPlans = ActionPlan::query()
            ->where('user_id', $user->id)
            ->orderByDesc('year')
            ->orderByDesc('month')
            ->get(['id', 'year', 'month', 'status', 'submitted_at', 'approved_at']);

        return Inertia::render('action-plans/index', [
            'isAdmin' => false,
            'year' => $year,
            'month' => $month,
            'plan' => $plan ? $this->serializePlanDetail($plan) : null,
            'historyPlans' => $historyPlans,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->hasSignature()) {
            Inertia::flash('toast', [
                'type' => 'warning',
                'message' => 'কর্মপরিকল্পনা তৈরি বা সাবমিট করার আগে অনুগ্রহ করে প্রোফাইলে আপনার স্বাক্ষর (Signature) আপলোড করুন।',
            ]);

            return redirect()->to(route('profile.edit').'#profile');
        }

        $validated = $request->validate([
            'year' => ['required', 'integer', 'min:2024', 'max:2035'],
            'month' => ['required', 'integer', 'min:1', 'max:12'],
            'action' => ['required', 'in:draft,submit'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.plan_date' => ['required', 'date'],
            'items.*.start_time' => ['nullable', 'string', 'max:32'],
            'items.*.end_time' => ['nullable', 'string', 'max:32'],
            'items.*.purpose' => ['nullable', 'string', 'max:1000'],
            'items.*.visit_location' => ['nullable', 'string', 'max:255'],
        ]);

        $plan = ActionPlan::query()->firstOrCreate(
            [
                'user_id' => $user->id,
                'year' => (int) $validated['year'],
                'month' => (int) $validated['month'],
            ],
            [
                'branch_id' => $user->branch_id,
                'status' => ActionPlan::STATUS_DRAFT,
            ],
        );

        if (! $plan->canEditPlan()) {
            abort(403, 'অনুমোদিত বা জমাকৃত কর্মপরিকল্পনা পরিবর্তন করা যাবে না।');
        }

        $plan->ensureAllMonthDatesExist();

        $filledCount = 0;
        foreach ($validated['items'] as $row) {
            $purpose = isset($row['purpose']) ? trim((string) $row['purpose']) : null;
            $location = isset($row['visit_location']) ? trim((string) $row['visit_location']) : null;
            $start = isset($row['start_time']) ? trim((string) $row['start_time']) : null;
            $end = isset($row['end_time']) ? trim((string) $row['end_time']) : null;

            if ($purpose || $location || $start || $end) {
                $filledCount++;
            }

            ActionPlanItem::query()
                ->where('action_plan_id', $plan->id)
                ->whereDate('plan_date', $row['plan_date'])
                ->update([
                    'start_time' => $start ?: null,
                    'end_time' => $end ?: null,
                    'purpose' => $purpose ?: null,
                    'visit_location' => $location ?: null,
                ]);
        }

        if ($validated['action'] === 'submit') {
            if ($filledCount === 0) {
                return back()->withErrors([
                    'items' => 'সাবমিট করার আগে অন্তত একটি দিনের সময়, উদ্দেশ্য এবং পরিদর্শনের স্থান লিখুন।',
                ]);
            }

            $plan->update([
                'branch_id' => $user->branch_id,
                'status' => ActionPlan::STATUS_SUBMITTED,
                'submitted_at' => now(),
                'rejection_reason' => null,
            ]);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => 'মাসিক কর্মপরিকল্পনা অনুমোদনের জন্য সফলভাবে জমা দেওয়া হয়েছে।',
            ]);
        } else {
            $plan->update([
                'branch_id' => $user->branch_id,
                'status' => ActionPlan::STATUS_DRAFT,
            ]);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => 'কর্মপরিকল্পনা খসড়া (Draft) হিসেবে সংরক্ষণ করা হয়েছে।',
            ]);
        }

        return redirect()->route('action-plans.index', [
            'year' => $plan->year,
            'month' => $plan->month,
        ]);
    }

    public function show(Request $request, ActionPlan $actionPlan): Response
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdmin() && $actionPlan->user_id !== $user->id) {
            abort(403);
        }

        $actionPlan->ensureAllMonthDatesExist();
        $actionPlan->load(['user.branch', 'branch', 'approver', 'items']);

        return Inertia::render('action-plans/show', [
            'plan' => $this->serializePlanDetail($actionPlan),
            'isAdmin' => $user->isAdmin(),
        ]);
    }

    public function submitOutcome(Request $request, ActionPlan $actionPlan): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($actionPlan->user_id !== $user->id) {
            abort(403);
        }

        if (! $actionPlan->isApproved()) {
            abort(403, 'কর্মপরিকল্পনা অনুমোদিত হওয়ার আগে কাজের ফলাফল জমা দেওয়া যাবে না।');
        }

        $validated = $request->validate([
            'item_id' => ['required', 'integer', 'exists:action_plan_items,id'],
            'work_outcome' => ['nullable', 'string', 'max:2000'],
        ]);

        $item = ActionPlanItem::query()
            ->where('action_plan_id', $actionPlan->id)
            ->findOrFail($validated['item_id']);

        $outcome = isset($validated['work_outcome']) ? trim((string) $validated['work_outcome']) : '';

        $item->update([
            'work_outcome' => $outcome !== '' ? $outcome : null,
            'outcome_submitted_at' => $outcome !== '' ? now() : null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'কাজের ফলাফল সফলভাবে সংরক্ষণ করা হয়েছে।',
        ]);

        return back();
    }

    public function approve(Request $request, ActionPlan $actionPlan): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdmin()) {
            abort(403);
        }

        if (! $user->hasSignature()) {
            Inertia::flash('toast', [
                'type' => 'warning',
                'message' => 'কর্মপরিকল্পনা অনুমোদন করার আগে অনুগ্রহ করে প্রোফাইলে আপনার স্বাক্ষর (Signature) আপলোড করুন।',
            ]);

            return redirect()->to(route('profile.edit').'#profile');
        }

        $actionPlan->update([
            'status' => ActionPlan::STATUS_APPROVED,
            'approved_by' => $user->id,
            'approved_at' => now(),
            'rejection_reason' => null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'কর্মপরিকল্পনা অনুমোদিত হয়েছে এবং কর্মচারীর অ্যাকাউন্ট আনলক করা হয়েছে।',
        ]);

        return back();
    }

    public function reject(Request $request, ActionPlan $actionPlan): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdmin()) {
            abort(403);
        }

        if (! $user->hasSignature()) {
            Inertia::flash('toast', [
                'type' => 'warning',
                'message' => 'কর্মপরিকল্পনা ফেরত পাঠানোর আগে অনুগ্রহ করে প্রোফাইলে আপনার স্বাক্ষর (Signature) আপলোড করুন।',
            ]);

            return redirect()->to(route('profile.edit').'#profile');
        }

        $validated = $request->validate([
            'rejection_reason' => ['required', 'string', 'max:1000'],
        ]);

        $actionPlan->update([
            'status' => ActionPlan::STATUS_REJECTED,
            'approved_by' => $user->id,
            'approved_at' => null,
            'rejection_reason' => trim($validated['rejection_reason']),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'কর্মপরিকল্পনাটি সংশোধনের জন্য ফেরত পাঠানো হয়েছে।',
        ]);

        return back();
    }

    public function destroy(Request $request, ActionPlan $actionPlan): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdmin()) {
            abort(403);
        }

        if ($actionPlan->isApproved()) {
            abort(403, 'অনুমোদিত কর্মপরিকল্পনা ডিলিট করা যাবে না।');
        }

        $year = $actionPlan->year;
        $month = $actionPlan->month;
        $actionPlan->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'অননুমোদিত কর্মপরিকল্পনা ডিলিট করা হয়েছে। কর্মচারীকে পুনরায় সাবমিট করতে হবে।',
        ]);

        return redirect()->route('action-plans.index', [
            'year' => $year,
            'month' => $month,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function serializePlanSummary(ActionPlan $plan): array
    {
        return [
            'id' => $plan->id,
            'year' => $plan->year,
            'month' => $plan->month,
            'status' => $plan->status,
            'submitted_at' => $plan->submitted_at?->toISOString(),
            'approved_at' => $plan->approved_at?->toISOString(),
            'rejection_reason' => $plan->rejection_reason,
            'user' => [
                'id' => $plan->user->id,
                'name' => $plan->user->name,
                'designation' => $plan->user->designation,
                'employee_code' => $plan->user->employee_code,
                'signature_url' => $plan->user->signatureUrl(),
            ],
            'branch' => $plan->branch ? [
                'id' => $plan->branch->id,
                'name' => $plan->branch->name,
            ] : null,
            'approver' => $plan->approver ? [
                'id' => $plan->approver->id,
                'name' => $plan->approver->name,
                'signature_url' => $plan->approver->signatureUrl(),
            ] : null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serializePlanDetail(ActionPlan $plan): array
    {
        return [
            ...$this->serializePlanSummary($plan),
            'can_edit_plan' => $plan->canEditPlan(),
            'items' => $plan->items->map(fn (ActionPlanItem $item) => [
                'id' => $item->id,
                'plan_date' => Carbon::parse($item->plan_date)->toDateString(),
                'start_time' => $item->start_time,
                'end_time' => $item->end_time,
                'purpose' => $item->purpose,
                'visit_location' => $item->visit_location,
                'work_outcome' => $item->work_outcome,
                'outcome_submitted_at' => $item->outcome_submitted_at?->toISOString(),
            ])->values()->all(),
        ];
    }
}
