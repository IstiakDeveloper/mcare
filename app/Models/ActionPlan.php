<?php

namespace App\Models;

use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $user_id
 * @property int|null $branch_id
 * @property int $year
 * @property int $month
 * @property string $status
 * @property CarbonInterface|null $submitted_at
 * @property int|null $approved_by
 * @property CarbonInterface|null $approved_at
 * @property string|null $rejection_reason
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 * @property-read User $user
 * @property-read Branch|null $branch
 * @property-read User|null $approver
 */
#[Fillable([
    'user_id',
    'branch_id',
    'year',
    'month',
    'status',
    'submitted_at',
    'approved_by',
    'approved_at',
    'rejection_reason',
])]
class ActionPlan extends Model
{
    use HasFactory;

    public const STATUS_DRAFT = 'draft';

    public const STATUS_SUBMITTED = 'submitted';

    public const STATUS_APPROVED = 'approved';

    public const STATUS_REJECTED = 'rejected';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'year' => 'integer',
            'month' => 'integer',
            'submitted_at' => 'datetime',
            'approved_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Branch, $this>
     */
    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * @return HasMany<ActionPlanItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(ActionPlanItem::class)->orderBy('plan_date');
    }

    public function isDraft(): bool
    {
        return $this->status === self::STATUS_DRAFT;
    }

    public function isSubmitted(): bool
    {
        return $this->status === self::STATUS_SUBMITTED;
    }

    public function isApproved(): bool
    {
        return $this->status === self::STATUS_APPROVED;
    }

    public function isRejected(): bool
    {
        return $this->status === self::STATUS_REJECTED;
    }

    public function canEditPlan(): bool
    {
        return in_array($this->status, [self::STATUS_DRAFT, self::STATUS_REJECTED], true);
    }

    /**
     * Ensure an ActionPlanItem row exists for every calendar day of this plan's month.
     */
    public function ensureAllMonthDatesExist(): void
    {
        $start = Carbon::create($this->year, $this->month, 1)->startOfMonth();
        $daysInMonth = $start->daysInMonth;

        $existingDates = $this->items()
            ->pluck('plan_date')
            ->map(fn ($date) => Carbon::parse($date)->toDateString())
            ->flip();

        $rows = [];
        $now = now();

        $weeklyHolidays = (array) config('action_plan.weekly_holidays', [5]);
        $fixedHolidays = (array) config('action_plan.fixed_holidays', []);
        $specificHolidays = (array) config('action_plan.specific_holidays', []);

        for ($day = 1; $day <= $daysInMonth; $day++) {
            $date = Carbon::create($this->year, $this->month, $day);
            $dateString = $date->toDateString();
            if (! $existingDates->has($dateString)) {
                $monthDay = $date->format('m-d');
                $defaultPurpose = null;

                if (isset($specificHolidays[$dateString])) {
                    $defaultPurpose = $specificHolidays[$dateString];
                } elseif (isset($fixedHolidays[$monthDay])) {
                    $defaultPurpose = $fixedHolidays[$monthDay];
                } elseif (in_array($date->dayOfWeek, $weeklyHolidays, true)) {
                    $defaultPurpose = 'সাপ্তাহিক ছুটি (Holiday)';
                }

                $rows[] = [
                    'action_plan_id' => $this->id,
                    'plan_date' => $dateString,
                    'purpose' => $defaultPurpose,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
        }

        if ($rows !== []) {
            ActionPlanItem::query()->insert($rows);
            $this->unsetRelation('items');
        }
    }
}
