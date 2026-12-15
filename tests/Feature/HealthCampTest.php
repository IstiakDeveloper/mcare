<?php

use App\Models\HealthCamp;

test('an officer can record a health camp for their branch', function () {
    $user = officer();

    $response = $this->actingAs($user)->post(route('health-camps.store'), [
        'activity_date' => now()->toDateString(),
        'service_data' => [
            'camp_name' => 'Eye screening camp',
            'location' => 'Branch courtyard',
            'patients_served' => 42,
            'services_provided' => 'BP, sugar, eye check',
        ],
    ]);

    $camp = HealthCamp::query()->first();

    $response->assertRedirect(route('health-camps.show', $camp));
    expect($camp)->not->toBeNull()
        ->and($camp->branch_id)->toBe($user->branch_id)
        ->and($camp->entered_by)->toBe($user->id)
        ->and($camp->service_data['camp_name'])->toBe('Eye screening camp');
});

test('health camp create page is available to signed-in officers', function () {
    $user = officer();

    $this->actingAs($user)
        ->get(route('health-camps.create'))
        ->assertOk();
});

test('an officer can create a draft camp, add beneficiaries one by one, and submit', function () {
    $user = officer();

    $createResponse = $this->actingAs($user)->post(route('health-camps.store'), [
        'activity_date' => now()->toDateString(),
        'status' => 'draft',
        'service_data' => [
            'camp_name' => 'PKSF ছক-১ ক্যাম্প',
            'location' => 'রামপুরা',
            'patients' => [],
        ],
    ]);

    $camp = HealthCamp::query()->first();
    expect($camp)->not->toBeNull()
        ->and($camp->status)->toBe(HealthCamp::STATUS_DRAFT);

    $createResponse->assertRedirect(route('health-camps.edit', $camp));

    $updateResponse = $this->actingAs($user)->put(route('health-camps.update', $camp), [
        'activity_date' => now()->toDateString(),
        'status' => 'submitted',
        'service_data' => [
            'camp_name' => 'PKSF ছক-১ ক্যাম্প',
            'location' => 'রামপুরা',
            'patients' => [
                [
                    'patient_name' => 'রহিমা বেগম',
                    'age' => '32',
                    'age_unit' => 'বছর',
                    'gender' => 'নারী',
                    'mobile' => '01700000000',
                    'is_member' => 'হ্যাঁ',
                    'samity_name_code' => 'শাপলা (১০১)',
                    'member_no' => 'M-12',
                    'relation' => 'সদস্য নিজে',
                    'is_disabled' => 'না',
                    'health_problem' => 'উচ্চ রক্তচাপ',
                    'health_card_updated' => 'হ্যাঁ',
                    'fee_amount' => '20',
                    'fee_waiver_reason' => '',
                ],
            ],
        ],
    ]);

    $updateResponse->assertRedirect(route('health-camps.show', $camp));
    $camp->refresh();

    expect($camp->status)->toBe(HealthCamp::STATUS_SUBMITTED)
        ->and($camp->submitted_at)->not->toBeNull()
        ->and($camp->service_data['patients_served'])->toBe(1)
        ->and($camp->service_data['member_count'])->toBe(1)
        ->and($camp->service_data['card_updated_count'])->toBe(1)
        ->and($camp->service_data['total_fee_collected'])->toEqual(20);
});

test('only the camp creator in their branch and admins can view a health camp', function () {
    $creator = officer();
    $otherOfficerSameBranch = officer(['branch_id' => $creator->branch_id]);
    $adminRoleId = \App\Models\Role::query()->where('slug', 'admin')->value('id');
    $adminUser = officer(['role_id' => $adminRoleId]);

    $camp = HealthCamp::factory()->create([
        'branch_id' => $creator->branch_id,
        'entered_by' => $creator->id,
        'status' => HealthCamp::STATUS_SUBMITTED,
    ]);

    $this->actingAs($creator)->get(route('health-camps.show', $camp))->assertOk();
    $this->actingAs($otherOfficerSameBranch)->get(route('health-camps.show', $camp))->assertForbidden();
    $this->actingAs($adminUser)->get(route('health-camps.show', $camp))->assertOk();
});
