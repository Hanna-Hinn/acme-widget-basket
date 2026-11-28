<?php

namespace Database\Factories;

use App\Models\DeliveryTier;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<DeliveryTier> */
class DeliveryTierFactory extends Factory
{
    public function definition(): array
    {
        return [
            'min_order_total' => fake()->unique()->numberBetween(0, 20_000),   // cents
            'cost' => fake()->numberBetween(0, 1_000),                          // cents
        ];
    }
}
