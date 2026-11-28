<?php

use App\Enums\OfferType;
use App\Models\DeliveryTier;
use App\Models\Offer;
use App\Models\Product;

it('seeds the products from the brief', function () {
    $this->seed();

    expect(Product::orderBy('code')->get()->map(fn (Product $p) => [$p->code, $p->name, $p->price->cents])->all())
        ->toBe([
            ['B01', 'Blue Widget', 795],
            ['G01', 'Green Widget', 2495],
            ['R01', 'Red Widget', 3295],
        ]);
});

it('seeds the delivery tiers from the brief', function () {
    $this->seed();

    expect(DeliveryTier::orderBy('min_order_total')->get()
        ->map(fn (DeliveryTier $t) => [$t->min_order_total->cents, $t->cost->cents])->all())
        ->toBe([
            [0, 495],     // under $50  → $4.95
            [5000, 295],  // under $90  → $2.95
            [9000, 0],    // $90 or more → free
        ]);
});

it('seeds the red widget offer as active', function () {
    $this->seed();

    $offer = Offer::sole();

    expect($offer->product->code)->toBe('R01')
        ->and($offer->type)->toBe(OfferType::BuyOneGetOneDiscounted)
        ->and($offer->discount_percent)->toBe(50)
        ->and($offer->is_active)->toBeTrue()
        ->and($offer->name)->toBe('Red Widget: buy one, get the second half price');
});

it('can be seeded twice without creating duplicates', function () {
    $this->seed();
    $this->seed();

    expect(Product::count())->toBe(3)
        ->and(DeliveryTier::count())->toBe(3)
        ->and(Offer::count())->toBe(1);
});
