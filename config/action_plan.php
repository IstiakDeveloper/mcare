<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Action Plan Account Lock Effective Date
    |--------------------------------------------------------------------------
    |
    | Field/branch employee accounts will only be locked for missing/unapproved
    | monthly Action Plans starting on or after this date (YYYY-MM-DD).
    |
    */
    'lock_effective_date' => env('ACTION_PLAN_LOCK_EFFECTIVE_DATE', '2027-01-01'),
];
