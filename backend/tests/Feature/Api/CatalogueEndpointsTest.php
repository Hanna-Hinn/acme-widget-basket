<?php

use App\Models\Offer;

beforeEach(fn () => $this->seed());

it('lists the products, sorted by name, with prices in dollars', function () {
    $this->getJson('/api/products')
        ->assertOk()
        ->assertExactJson(['data' => [
            ['code' => 'B01', 'name' => 'Blue Widget', 'price' => '7.95'],
            ['code' => 'G01', 'name' => 'Green Widget', 'price' => '24.95'],
            ['code' => 'R01', 'name' => 'Red Widget', 'price' => '32.95'],
        ]]);
});

it('lists the delivery tiers, lowest first, in dollars', function () {
    $this->getJson('/api/delivery-tiers')
        ->assertOk()
        ->assertExactJson(['data' => [
            ['min_order_total' => '0.00', 'cost' => '4.95'],
            ['min_order_total' => '50.00', 'cost' => '2.95'],
            ['min_order_total' => '90.00', 'cost' => '0.00'],
        ]]);
});

it('lists the active offers', function () {
    $this->getJson('/api/offers')
        ->assertOk()
        ->assertExactJson(['data' => [[
            'name' => 'Red Widget: buy one, get the second half price',
            'type' => 'buy_one_get_one_discounted',
            'product_code' => 'R01',
            'discount_percent' => 50,
        ]]]);
});

it('does not list offers that are switched off', function () {
    Offer::query()->update(['is_active' => false]);

    $this->getJson('/api/offers')->assertOk()->assertExactJson(['data' => []]);
});
