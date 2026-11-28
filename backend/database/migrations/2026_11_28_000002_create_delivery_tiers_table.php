<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('delivery_tiers', function (Blueprint $table) {
            $table->id();
            // Orders worth AT LEAST this much (cents, after discounts) pay `cost`; one tier must start at 0.
            $table->unsignedInteger('min_order_total')->unique();
            $table->unsignedInteger('cost');          // in cents; 0 = free delivery
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('delivery_tiers');
    }
};
