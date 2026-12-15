<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('health_camps', function (Blueprint $table) {
            $table->string('status', 20)->default('submitted')->after('activity_date');
            $table->timestamp('submitted_at')->nullable()->after('service_data');

            $table->index(['entered_by', 'status']);
        });
    }

    public function down(): void
    {
        Schema::table('health_camps', function (Blueprint $table) {
            $table->dropIndex(['entered_by', 'status']);
            $table->dropColumn(['status', 'submitted_at']);
        });
    }
};
