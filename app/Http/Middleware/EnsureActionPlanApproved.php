<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class EnsureActionPlanApproved
{
    /**
     * Lock operational routes for field/branch employees until their current month's Action Plan is approved.
     */
    public function handle(Request $request, Closure $next): Response
    {
        /** @var User|null $user */
        $user = $request->user();

        if (! $user || ! $user->isActionPlanLockEffective()) {
            return $next($request);
        }

        if ($user->hasApprovedActionPlanForMonth()) {
            return $next($request);
        }

        if (! $user->hasSignature()) {
            Inertia::flash('toast', [
                'type' => 'warning',
                'message' => 'কাজ শুরু করার আগে আপনার প্রোফাইলে স্বাক্ষর (Signature) আপলোড করুন এবং মাসিক কর্মপরিকল্পনা জমা দিন।',
            ]);

            return redirect()->to(route('profile.edit').'#profile');
        }

        Inertia::flash('toast', [
            'type' => 'warning',
            'message' => 'আপনার অ্যাকাউন্ট লক আছে। চলতি মাসের কর্মপরিকল্পনা (Action Plan) জমা দিয়ে অ্যাডমিন অনুমোদন নিন।',
        ]);

        return redirect()->route('action-plans.index');
    }
}
