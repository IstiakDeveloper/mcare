<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('action_plan_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('action_plan_id')->constrained()->cascadeOnDelete();
            $table->date('plan_date');
            $table->string('start_time', 32)->nullable();
            $table->string('end_time', 32)->nullable();
            $table->text('purpose')->nullable();
            $table->string('visit_location')->nullable();
            $table->text('work_outcome')->nullable();
            $table->timestamp('outcome_submitted_at')->nullable();
            $table->timestamps();

            $table->unique(['action_plan_id', 'plan_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('action_plan_items');
    }
};
