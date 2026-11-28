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
            // Orders worth AT LEAST this much (dollars, after discounts) pay `cost`; one tier must start at 0.
            $table->decimal('min_order_total', 8, 2)->unique();
            $table->decimal('cost', 8, 2);            // in dollars; 0 = free delivery
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('delivery_tiers');
    }
};
