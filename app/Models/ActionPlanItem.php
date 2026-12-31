<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $action_plan_id
 * @property CarbonInterface $plan_date
 * @property string|null $start_time
 * @property string|null $end_time
 * @property string|null $purpose
 * @property string|null $visit_location
 * @property string|null $work_outcome
 * @property CarbonInterface|null $outcome_submitted_at
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 * @property-read ActionPlan $actionPlan
 */
#[Fillable([
    'action_plan_id',
    'plan_date',
    'start_time',
    'end_time',
    'purpose',
    'visit_location',
    'work_outcome',
    'outcome_submitted_at',
])]
class ActionPlanItem extends Model
{
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'plan_date' => 'date',
            'outcome_submitted_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<ActionPlan, $this>
     */
    public function actionPlan(): BelongsTo
    {
        return $this->belongsTo(ActionPlan::class);
    }
}
