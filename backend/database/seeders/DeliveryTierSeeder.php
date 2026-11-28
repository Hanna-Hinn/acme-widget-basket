<?php

namespace Database\Seeders;

use App\Models\DeliveryTier;
use Illuminate\Database\Seeder;

/** The brief's delivery charges. Safe to run again: rows are matched on `min_order_total`. */
class DeliveryTierSeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            ['min_order_total' => 0, 'cost' => 4.95],      // under $50: $4.95
            ['min_order_total' => 50, 'cost' => 2.95],     // under $90: $2.95
            ['min_order_total' => 90, 'cost' => 0],        // $90 or more: free
        ] as $tier) {
            DeliveryTier::updateOrCreate(['min_order_total' => $tier['min_order_total']], $tier);
        }
    }
}
