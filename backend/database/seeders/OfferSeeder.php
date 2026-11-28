<?php

namespace Database\Seeders;

use App\Enums\OfferType;
use App\Models\Offer;
use App\Models\Product;
use Illuminate\Database\Seeder;

/** The brief's offer. Safe to run again: matched on `product_id` (one offer per product). */
class OfferSeeder extends Seeder
{
    public function run(): void
    {
        $redWidget = Product::where('code', 'R01')->firstOrFail();

        Offer::updateOrCreate(['product_id' => $redWidget->id], [
            'name' => 'Red Widget: buy one, get the second half price',
            'type' => OfferType::BuyOneGetOneDiscounted,
            'discount_percent' => 50,
            'is_active' => true,
        ]);
    }
}
