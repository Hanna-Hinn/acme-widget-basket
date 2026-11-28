<?php

use App\Basket\Money;
use App\Enums\OfferType;
use App\Models\DeliveryTier;
use App\Models\Offer;
use App\Models\Product;
use Illuminate\Database\UniqueConstraintViolationException;

it('stores prices as integer cents and reads them back as Money', function () {
    $product = Product::factory()->create(['price' => Money::ofCents(3295)]);

    expect($product->fresh()->price)->toBeInstanceOf(Money::class)
        ->and($product->fresh()->price->cents)->toBe(3295)
        ->and($product->getRawOriginal('price'))->toBe(3295);
});

it('reads delivery tier amounts back as Money', function () {
    $tier = DeliveryTier::factory()->create(['min_order_total' => Money::ofCents(5000), 'cost' => Money::ofCents(295)]);

    expect($tier->fresh()->min_order_total->cents)->toBe(5000)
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
