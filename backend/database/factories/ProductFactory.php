<?php

namespace Database\Factories;

use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Product> */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        return [
            'code' => fake()->unique()->bothify('?##'),
            'name' => ucfirst(fake()->colorName()).' Widget',
            'price' => fake()->numberBetween(100, 10_000),   // cents
        ];
    }
}
