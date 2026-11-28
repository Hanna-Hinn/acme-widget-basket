<?php

use App\Basket\Money;
use App\Enums\OfferType;
use App\Models\DeliveryTier;
use App\Models\Offer;
use App\Models\Product;
use Illuminate\Database\UniqueConstraintViolationException;

it('stores prices in dollars and reads them back as Money in whole cents', function () {
    $product = Product::factory()->create(['price' => Money::ofCents(3295)]);

    // Compared as a number: how a decimal column comes back (32.95 or "32.95") depends on the database.
    expect((float) $product->fresh()->getRawOriginal('price'))->toBe(32.95)
        ->and($product->fresh()->price)->toBeInstanceOf(Money::class)
        ->and($product->fresh()->price->cents)->toBe(3295);
});

// Floating point can't hold most dollar amounts exactly (1.15 × 100 = 114.99999999999999),
// so the cast must ROUND to the nearest cent, never truncate.
it('converts dollar amounts to exact cents', function (float $dollars, int $cents) {
    $product = Product::factory()->create(['price' => $dollars]);

    expect($product->fresh()->price->cents)->toBe($cents);
})->with([
    '$1.15' => [1.15, 115],
    '$4.95' => [4.95, 495],
    '$0.29' => [0.29, 29],
    '$19.99' => [19.99, 1999],
    '$32.95' => [32.95, 3295],
]);

it('stores delivery tier amounts in dollars and reads them back as Money', function () {
    $tier = DeliveryTier::factory()->create(['min_order_total' => Money::ofCents(5000), 'cost' => Money::ofCents(295)]);

    // Compared as numbers: how a decimal column comes back (50, "50.00", 50.0) depends on the database.
    expect((float) $tier->fresh()->getRawOriginal('min_order_total'))->toBe(50.0)
        ->and((float) $tier->fresh()->getRawOriginal('cost'))->toBe(2.95)
        ->and($tier->fresh()->min_order_total->cents)->toBe(5000)
        ->and($tier->fresh()->cost->cents)->toBe(295);
});

it('reads the offer type back as an OfferType enum', function () {
    $offer = Offer::factory()->create(['type' => OfferType::BuyOneGetOneDiscounted]);

    expect($offer->fresh()->type)->toBe(OfferType::BuyOneGetOneDiscounted);
});

it('links an offer to its product', function () {
    $product = Product::factory()->create();
    $offer = Offer::factory()->for($product)->create();

    expect($offer->product->is($product))->toBeTrue()
        ->and($product->offers->sole()->is($offer))->toBeTrue();
});

it('lists only active offers through the active scope', function () {
    $active = Offer::factory()->create();
    Offer::factory()->inactive()->create();

    expect(Offer::active()->pluck('id')->all())->toBe([$active->id]);
});

it('refuses a second offer for the same product', function () {
    $product = Product::factory()->create();
    Offer::factory()->for($product)->create();

    Offer::factory()->for($product)->create();
})->throws(UniqueConstraintViolationException::class);

it('refuses two products with the same code', function () {
    Product::factory()->create(['code' => 'R01']);

    Product::factory()->create(['code' => 'R01']);
})->throws(UniqueConstraintViolationException::class);
