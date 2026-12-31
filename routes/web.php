<?php

use App\Http\Controllers\ActionPlanController;
use App\Http\Controllers\AdminHrmSyncController;
use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\AttachmentUploadController;
use App\Http\Controllers\DailyActivityController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FeeCollectionController;
use App\Http\Controllers\FollowUpController;
use App\Http\Controllers\HealthCampController;
use App\Http\Controllers\HealthCardDisburseController;
use App\Http\Controllers\ReferralController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\TaskFormController;
use App\Http\Middleware\EnsureActionPlanApproved;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;

Route::get('/manifest.webmanifest', function () {
    return response((string) file_get_contents(resource_path('pwa/manifest.webmanifest')), 200, [
        'Content-Type' => 'application/manifest+json',
        'Cache-Control' => 'no-cache',
    ]);
})->name('pwa.manifest');

Route::get('/sw.js', function () {
    return response((string) file_get_contents(resource_path('pwa/sw.js')), 200, [
        'Content-Type' => 'application/javascript',
        'Service-Worker-Allowed' => '/',
        'Cache-Control' => 'no-cache, no-store, must-revalidate',
    ]);
})->name('pwa.service-worker');

Route::get('/offline.html', function () {
    return response((string) file_get_contents(resource_path('pwa/offline.html')), 200, [
        'Content-Type' => 'text/html; charset=UTF-8',
    ]);
})->name('pwa.offline');

Route::get('/', function () {
    return Auth::check()
        ? redirect()->route('dashboard')
        : redirect()->route('login');
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('action-plans', [ActionPlanController::class, 'index'])->name('action-plans.index');
    Route::post('action-plans', [ActionPlanController::class, 'store'])->name('action-plans.store');
    Route::get('action-plans/{actionPlan}', [ActionPlanController::class, 'show'])->name('action-plans.show');
    Route::post('action-plans/{actionPlan}/outcome', [ActionPlanController::class, 'submitOutcome'])->name('action-plans.outcome');
    Route::post('action-plans/{actionPlan}/approve', [ActionPlanController::class, 'approve'])->name('action-plans.approve');
    Route::post('action-plans/{actionPlan}/reject', [ActionPlanController::class, 'reject'])->name('action-plans.reject');
    Route::delete('action-plans/{actionPlan}', [ActionPlanController::class, 'destroy'])->name('action-plans.destroy');

    Route::middleware([EnsureActionPlanApproved::class])->group(function () {
        Route::get('dashboard', DashboardController::class)->name('dashboard');

        Route::get('tasks/{taskType}/{taskSubtype?}', [TaskFormController::class, 'show'])
            ->name('tasks.show');

        Route::get('activities', [DailyActivityController::class, 'index'])->name('activities.index');
        Route::post('activities', [DailyActivityController::class, 'store'])->name('activities.store');
        Route::get('activities/{activity}', [DailyActivityController::class, 'show'])->name('activities.show');
        Route::put('activities/{activity}', [DailyActivityController::class, 'update'])->name('activities.update');
        Route::delete('activities/{activity}', [DailyActivityController::class, 'destroy'])->name('activities.destroy');

        Route::get('health-camps', [HealthCampController::class, 'index'])->name('health-camps.index');
        Route::get('health-camps/create', [HealthCampController::class, 'create'])->name('health-camps.create');
        Route::post('health-camps', [HealthCampController::class, 'store'])->name('health-camps.store');
        Route::get('health-camps/{healthCamp}', [HealthCampController::class, 'show'])->name('health-camps.show');
        Route::get('health-camps/{healthCamp}/edit', [HealthCampController::class, 'edit'])->name('health-camps.edit');
        Route::put('health-camps/{healthCamp}', [HealthCampController::class, 'update'])->name('health-camps.update');
        Route::delete('health-camps/{healthCamp}', [HealthCampController::class, 'destroy'])->name('health-camps.destroy');

        Route::get('fee-collections', [FeeCollectionController::class, 'index'])->name('fee-collections.index');
        Route::post('fee-collections', [FeeCollectionController::class, 'store'])->name('fee-collections.store');
        Route::delete('fee-collections/{feeCollection}', [FeeCollectionController::class, 'destroy'])->name('fee-collections.destroy');

        Route::get('health-cards', [HealthCardDisburseController::class, 'index'])->name('health-cards.index');
        Route::post('health-cards', [HealthCardDisburseController::class, 'store'])->name('health-cards.store');
        Route::put('health-cards/{healthCard}', [HealthCardDisburseController::class, 'update'])->name('health-cards.update');
        Route::delete('health-cards/{healthCard}', [HealthCardDisburseController::class, 'destroy'])->name('health-cards.destroy');

        Route::get('referrals', [ReferralController::class, 'index'])->name('referrals.index');
        Route::post('referrals', [ReferralController::class, 'store'])->name('referrals.store');

        Route::get('follow-ups', [FollowUpController::class, 'index'])->name('follow-ups.index');
        Route::post('follow-ups/referred', [FollowUpController::class, 'storeReferred'])->name('follow-ups.referred');
        Route::post('follow-ups', [FollowUpController::class, 'storeCustom'])->name('follow-ups.store');

        Route::get('reports', [ReportController::class, 'index'])->name('reports.index');
        Route::get('admin/users', [AdminUserController::class, 'index'])->name('admin.users.index');
        Route::post('admin/users', [AdminUserController::class, 'store'])->name('admin.users.store');
        Route::put('admin/users/{user}', [AdminUserController::class, 'update'])->name('admin.users.update');
        Route::delete('admin/users/{user}', [AdminUserController::class, 'destroy'])->name('admin.users.destroy');
        Route::post('admin/sync-hrm', [AdminHrmSyncController::class, 'sync'])->name('admin.hrm.sync');
        Route::get('admin/sync-status', [AdminHrmSyncController::class, 'status'])->name('admin.hrm.status');

        Route::post('attachments/upload', [AttachmentUploadController::class, 'upload'])->name('attachments.upload');
    });
});

Route::post('api/hrm/sync', [AdminHrmSyncController::class, 'sync'])->name('api.hrm.sync');

require __DIR__.'/settings.php';
