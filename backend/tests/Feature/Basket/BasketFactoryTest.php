<?php

use App\Basket\Basket;
use App\Basket\BasketFactory;
use App\Enums\OfferType;
use App\Models\DeliveryTier;
use App\Models\Offer;
use App\Models\Product;

function quoteFromDatabase(array $codes): int
{
    $basket = app(BasketFactory::class)->make();
    foreach ($codes as $code) {
        $basket->add($code);
    }

    return $basket->total()->cents;
}

it('builds a basket from the seeded catalogue, delivery tiers and offer', function () {
    $this->seed();

    expect(quoteFromDatabase(['R01', 'R01']))->toBe(5437);
});

it('leaves out offers that are switched off', function () {
    $this->seed();
    Offer::query()->update(['is_active' => false]);

    expect(quoteFromDatabase(['R01', 'R01']))->toBe(6590 + 295);   // no discount; $65.90 → $2.95 delivery
});

it('follows the database when the business changes a delivery tier', function () {
    $this->seed();
    DeliveryTier::where('min_order_total', 0)->update(['cost' => '9.99']);

    expect(quoteFromDatabase(['B01']))->toBe(795 + 999);
});

// If a new OfferType case is added without a match arm in BasketFactory, this fails.
it('can build a rule for every kind of offer', function (OfferType $type) {
    $this->seed();
    Offer::query()->delete();
    Offer::factory()->for(Product::where('code', 'G01')->sole())->create(['type' => $type]);

    expect(app(BasketFactory::class)->make())->toBeInstanceOf(Basket::class);
})->with(OfferType::cases());
