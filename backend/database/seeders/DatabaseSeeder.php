<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the brief's products, delivery tiers and offer. Safe to run more than once.
     */
    public function run(): void
    {
        $this->call([
            ProductSeeder::class,
            DeliveryTierSeeder::class,
            OfferSeeder::class,   // needs the products
        ]);
    }
}
