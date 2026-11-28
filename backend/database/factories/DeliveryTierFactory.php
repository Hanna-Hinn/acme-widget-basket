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
            'min_order_total' => fake()->unique()->numberBetween(0, 200),   // whole dollars
            'cost' => fake()->randomFloat(2, 0, 10),                         // dollars
        ];
    }
}
