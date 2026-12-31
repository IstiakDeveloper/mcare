<?php

use App\Models\ActionPlan;
use App\Models\Role;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('employee account is not locked before 2027-01-01', function () {
    Carbon::setTestNow('2026-12-31 12:00:00');
    $employee = officer(['signature_path' => null]);

    $this->actingAs($employee)
        ->get(route('dashboard'))
        ->assertOk();

    Carbon::setTestNow();
});

test('employee without signature is redirected to profile when trying to create action plan or access dashboard on or after 2027-01-01', function () {
    Carbon::setTestNow('2027-01-01 09:00:00');
    $employee = officer(['signature_path' => null]);

    $this->actingAs($employee)
        ->get(route('dashboard'))
        ->assertRedirect(route('profile.edit').'#profile');

    $this->actingAs($employee)
        ->post(route('action-plans.store'), [
            'year' => now()->year,
            'month' => now()->month,
            'action' => 'submit',
            'items' => [
                [
                    'plan_date' => now()->startOfMonth()->toDateString(),
                    'start_time' => '09:00',
                    'end_time' => '17:00',
                    'purpose' => 'Field visit',
                    'visit_location' => 'Naogaon',
                ],
            ],
        ])
        ->assertRedirect(route('profile.edit').'#profile');

    Carbon::setTestNow();
});

test('user can upload and delete signature in profile', function () {
    Storage::fake('public');

    $employee = officer(['signature_path' => null]);
    $file = UploadedFile::fake()->image('signature.png', 200, 80);

    $this->actingAs($employee)
        ->post(route('profile.signature.update'), [
            'signature' => $file,
        ])
        ->assertRedirect(route('profile.edit'));

    $employee->refresh();
    expect($employee->signature_path)->not->toBeNull();
    Storage::disk('public')->assertExists($employee->signature_path);

    $oldPath = $employee->signature_path;

    $this->actingAs($employee)
        ->delete(route('profile.signature.destroy'))
        ->assertRedirect(route('profile.edit'));

    $employee->refresh();
    expect($employee->signature_path)->toBeNull();
    Storage::disk('public')->assertMissing($oldPath);
});

test('employee account is locked from 2027-01-01 until current month action plan is approved', function () {
    Carbon::setTestNow('2027-01-01 09:00:00');
    $employee = officer(['signature_path' => 'signatures/emp.png']);

    // No approved plan yet -> locked out of dashboard
    $this->actingAs($employee)
        ->get(route('dashboard'))
        ->assertRedirect(route('action-plans.index'));

    // Visiting action-plans auto-initializes the month with all dates
    $this->actingAs($employee)
        ->get(route('action-plans.index'))
        ->assertOk();

    $plan = ActionPlan::query()
        ->where('user_id', $employee->id)
        ->where('year', now()->year)
        ->where('month', now()->month)
        ->first();

    expect($plan)->not->toBeNull()
        ->and($plan->items()->count())->toBe(now()->daysInMonth);

    // Verify Friday (2027-01-01) auto-populates weekly holiday
    $jan1 = $plan->items()->whereDate('plan_date', '2027-01-01')->first();
    expect($jan1?->purpose)->toBe('সাপ্তাহিক ছুটি (Holiday)');

    // Submit the action plan
    $firstDate = now()->startOfMonth()->toDateString();
    $this->actingAs($employee)
        ->post(route('action-plans.store'), [
            'year' => now()->year,
            'month' => now()->month,
            'action' => 'submit',
            'items' => [
                [
                    'plan_date' => $firstDate,
                    'start_time' => '09:00',
                    'end_time' => '17:00',
                    'purpose' => 'Uthan Boithok',
                    'visit_location' => 'Ukilpara',
                ],
            ],
        ])
        ->assertRedirect(route('action-plans.index', [
            'year' => now()->year,
            'month' => now()->month,
        ]));

    $plan->refresh();
    expect($plan->status)->toBe(ActionPlan::STATUS_SUBMITTED);

    // Still locked while submitted (not yet approved)
    $this->actingAs($employee)
        ->get(route('dashboard'))
        ->assertRedirect(route('action-plans.index'));

    Carbon::setTestNow();
});

test('admin without signature is redirected to profile when approving or rejecting', function () {
    seedCatalog();
    $adminRole = Role::query()->where('slug', 'admin')->first();
    $adminNoSig = User::factory()->create([
        'role_id' => $adminRole->id,
        'email_verified_at' => now(),
        'signature_path' => null,
    ]);

    $employee = officer(['signature_path' => 'signatures/emp.png']);
    $plan = ActionPlan::query()->create([
        'user_id' => $employee->id,
        'branch_id' => $employee->branch_id,
        'year' => now()->year,
        'month' => now()->month,
        'status' => ActionPlan::STATUS_SUBMITTED,
        'submitted_at' => now(),
    ]);

    $this->actingAs($adminNoSig)
        ->post(route('action-plans.approve', $plan))
        ->assertRedirect(route('profile.edit').'#profile');

    $this->actingAs($adminNoSig)
        ->post(route('action-plans.reject', $plan), [
            'rejection_reason' => 'Incomplete',
        ])
        ->assertRedirect(route('profile.edit').'#profile');

    expect($plan->fresh()->status)->toBe(ActionPlan::STATUS_SUBMITTED);
});

test('admin with signature can reject and approve action plan and unlock employee account', function () {
    seedCatalog();
    $adminRole = Role::query()->where('slug', 'admin')->first();
    $admin = User::factory()->create([
        'role_id' => $adminRole->id,
        'email_verified_at' => now(),
        'signature_path' => 'signatures/admin.png',
    ]);

    $employee = officer(['signature_path' => 'signatures/emp.png']);
    $plan = ActionPlan::query()->create([
        'user_id' => $employee->id,
        'branch_id' => $employee->branch_id,
        'year' => now()->year,
        'month' => now()->month,
        'status' => ActionPlan::STATUS_SUBMITTED,
        'submitted_at' => now(),
    ]);
    $plan->ensureAllMonthDatesExist();

    // Reject first
    $this->actingAs($admin)
        ->post(route('action-plans.reject', $plan), [
            'rejection_reason' => 'Add visit locations',
        ])
        ->assertRedirect();

    expect($plan->fresh()->status)->toBe(ActionPlan::STATUS_REJECTED)
        ->and($plan->fresh()->rejection_reason)->toBe('Add visit locations');

    // Employee resubmits
    $this->actingAs($employee)
        ->post(route('action-plans.store'), [
            'year' => now()->year,
            'month' => now()->month,
            'action' => 'submit',
            'items' => [
                [
                    'plan_date' => now()->startOfMonth()->toDateString(),
                    'start_time' => '09:00',
                    'end_time' => '17:00',
                    'purpose' => 'Health Awareness',
                    'visit_location' => 'Naogaon Sadar',
                ],
            ],
        ])
        ->assertRedirect();

    // Admin approves
    $this->actingAs($admin)
        ->post(route('action-plans.approve', $plan))
        ->assertRedirect();

    $plan->refresh();
    expect($plan->status)->toBe(ActionPlan::STATUS_APPROVED)
        ->and($plan->approved_by)->toBe($admin->id)
        ->and($plan->approved_at)->not->toBeNull();

    // Employee account is now unlocked
    $this->actingAs($employee)
        ->get(route('dashboard'))
        ->assertOk();

    // Employee submits daily outcome for day 1; day 2 remains null (blank)
    $items = $plan->items()->orderBy('plan_date')->get();
    $day1 = $items[0];
    $day2 = $items[1];

    $this->actingAs($employee)
        ->post(route('action-plans.outcome', $plan), [
            'item_id' => $day1->id,
            'work_outcome' => 'Completed 12 household visits',
        ])
        ->assertRedirect();

    expect($day1->fresh()->work_outcome)->toBe('Completed 12 household visits')
        ->and($day2->fresh()->work_outcome)->toBeNull();
});

test('admin can delete unapproved action plan so employee must submit again, but cannot delete approved plan', function () {
    seedCatalog();
    $adminRole = Role::query()->where('slug', 'admin')->first();
    $admin = User::factory()->create([
        'role_id' => $adminRole->id,
        'email_verified_at' => now(),
        'signature_path' => 'signatures/admin.png',
    ]);

    $employee = officer(['signature_path' => 'signatures/emp.png']);

    $unapprovedPlan = ActionPlan::query()->create([
        'user_id' => $employee->id,
        'branch_id' => $employee->branch_id,
        'year' => 2027,
        'month' => 1,
        'status' => ActionPlan::STATUS_SUBMITTED,
        'submitted_at' => now(),
    ]);
    $unapprovedPlan->ensureAllMonthDatesExist();

    // Non-admin cannot delete
    $this->actingAs($employee)
        ->delete(route('action-plans.destroy', $unapprovedPlan))
        ->assertForbidden();

    // Admin deletes unapproved plan
    $this->actingAs($admin)
        ->delete(route('action-plans.destroy', $unapprovedPlan))
        ->assertRedirect(route('action-plans.index', ['year' => 2027, 'month' => 1]));

    expect(ActionPlan::query()->find($unapprovedPlan->id))->toBeNull();

    // Employee can submit a fresh plan again
    $this->actingAs($employee)
        ->post(route('action-plans.store'), [
            'year' => 2027,
            'month' => 1,
            'action' => 'submit',
            'items' => [
                [
                    'plan_date' => '2027-01-01',
                    'start_time' => '09:00',
                    'end_time' => '17:00',
                    'purpose' => 'Fresh Plan',
                    'visit_location' => 'Naogaon',
                ],
            ],
        ])
        ->assertRedirect();

    $newPlan = ActionPlan::query()->where('user_id', $employee->id)->where('year', 2027)->where('month', 1)->first();
    expect($newPlan)->not->toBeNull()
        ->and($newPlan->status)->toBe(ActionPlan::STATUS_SUBMITTED);

    // Approve it, then verify Admin cannot delete approved plan
    $this->actingAs($admin)
        ->post(route('action-plans.approve', $newPlan))
        ->assertRedirect();

    $this->actingAs($admin)
        ->delete(route('action-plans.destroy', $newPlan))
        ->assertForbidden();

    expect(ActionPlan::query()->find($newPlan->id))->not->toBeNull();
});
