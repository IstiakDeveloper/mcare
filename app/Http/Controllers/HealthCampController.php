<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreHealthCampRequest;
use App\Models\Branch;
use App\Models\HealthCamp;
use App\Models\User;
use App\Services\ActivitySubmissionService;
use App\Support\FormSchema;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HealthCampController extends Controller
{
    public function index(Request $request): Response|JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $camps = HealthCamp::query()
            ->with(['branch', 'enteredBy'])
            ->when(
                ! $user->isAdmin(),
                fn ($query) => $query
                    ->where('branch_id', $user->branch_id)
                    ->where('entered_by', $user->id),
            )
            ->latest('activity_date')
            ->latest()
            ->paginate(15)
            ->withQueryString();

        if ($request->expectsJson() || $request->is('api/*')) {
            return response()->json($camps);
        }

        return Inertia::render('health-camps/index', [
            'camps' => $camps,
        ]);
    }

    public function create(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        $user->loadMissing('branch');

        $branches = $user->isAdmin()
            ? Branch::query()->active()->orderBy('name')->get(['id', 'name', 'branch_code'])
            : new Collection;

        $activeDraft = HealthCamp::query()
            ->where('entered_by', $user->id)
            ->when(! $user->isAdmin(), fn ($q) => $q->where('branch_id', $user->branch_id))
            ->where('status', HealthCamp::STATUS_DRAFT)
            ->latest()
            ->first(['id', 'activity_date', 'branch_id', 'service_data']);

        return Inertia::render('health-camps/form', [
            'schema' => FormSchema::forHealthCamp(),
            'branches' => $branches,
            'selectedBranchId' => $user->branch_id,
            'today' => now()->toDateString(),
            'activeDraft' => $activeDraft,
        ]);
    }

    public function store(StoreHealthCampRequest $request, ActivitySubmissionService $service): RedirectResponse|JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $camp = $service->submitHealthCamp($user, $request->validated());
        $camp->load(['branch', 'enteredBy']);

        if ($request->expectsJson() || $request->is('api/*')) {
            return response()->json(['data' => $camp], 201);
        }

        if ($camp->isDraft()) {
            Inertia::flash('toast', [
                'type' => 'success',
                'message' => 'Health camp started. Add beneficiaries as the camp continues.',
            ]);

            return redirect()->route('health-camps.edit', $camp);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Health camp recorded.',
        ]);

        if ($request->boolean('stay_on_dashboard')) {
            return redirect()->route('dashboard')->with('status', 'Health camp recorded successfully.');
        }

        return redirect()->route('health-camps.show', $camp);
    }

    public function show(Request $request, HealthCamp $healthCamp): Response|JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $this->canAccessCamp($user, $healthCamp)) {
            abort(403);
        }

        $healthCamp->load(['branch', 'enteredBy']);

        if ($request->expectsJson() || $request->is('api/*')) {
            return response()->json(['data' => $healthCamp]);
        }

        return Inertia::render('health-camps/show', [
            'camp' => $healthCamp,
        ]);
    }

    public function edit(Request $request, HealthCamp $healthCamp): Response|RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $this->canAccessCamp($user, $healthCamp)) {
            abort(403);
        }

        if ($healthCamp->isSubmitted() && ! $user->isAdmin()) {
            return redirect()->route('health-camps.show', $healthCamp);
        }

        $user->loadMissing('branch');

        $branches = $user->isAdmin()
            ? Branch::query()->active()->orderBy('name')->get(['id', 'name', 'branch_code'])
            : new Collection;

        return Inertia::render('health-camps/form', [
            'schema' => FormSchema::forHealthCamp(),
            'branches' => $branches,
            'selectedBranchId' => $healthCamp->branch_id,
            'today' => now()->toDateString(),
            'camp' => $healthCamp,
        ]);
    }

    public function update(StoreHealthCampRequest $request, HealthCamp $healthCamp, ActivitySubmissionService $service): RedirectResponse|JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $this->canAccessCamp($user, $healthCamp)) {
            abort(403);
        }

        if ($healthCamp->isSubmitted() && ! $user->isAdmin()) {
            abort(403, 'Submitted health camps cannot be edited.');
        }

        $camp = $service->updateHealthCamp($healthCamp, $request->validated());
        $camp->load(['branch', 'enteredBy']);

        if ($request->expectsJson() || $request->is('api/*')) {
            return response()->json(['data' => $camp]);
        }

        if ($camp->isDraft()) {
            Inertia::flash('toast', [
                'type' => 'success',
                'message' => 'Health camp draft saved.',
            ]);

            return redirect()->route('health-camps.edit', $camp);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Health camp submitted successfully.',
        ]);

        return redirect()->route('health-camps.show', $camp);
    }

    public function destroy(Request $request, HealthCamp $healthCamp): RedirectResponse|JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $this->canAccessCamp($user, $healthCamp)) {
            abort(403);
        }

        if ($healthCamp->isSubmitted() && ! $user->isAdmin()) {
            abort(403, 'Submitted health camps cannot be deleted.');
        }

        $healthCamp->delete();

        if ($request->expectsJson() || $request->is('api/*')) {
            return response()->json(['deleted' => true]);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Health camp draft deleted.',
        ]);

        return redirect()->route('health-camps.index');
    }

    private function canAccessCamp(User $user, HealthCamp $healthCamp): bool
    {
        if ($user->isAdmin()) {
            return true;
        }

        return (int) $healthCamp->branch_id === (int) $user->branch_id
            && (int) $healthCamp->entered_by === (int) $user->id;
    }
}
