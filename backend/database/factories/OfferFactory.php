<?php

namespace Database\Factories;

use App\Enums\OfferType;
use App\Models\Offer;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Offer> */
class OfferFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => 'Buy one, get the second half price',
            'type' => OfferType::BuyOneGetOneDiscounted,
            'product_id' => Product::factory(),
            'discount_percent' => 50,
            'is_active' => true,
        ];
    }

    public function inactive(): static
    {
        return $this->state(['is_active' => false]);
    }
}
