<?php

use App\Basket\Money;
use App\Basket\TieredDelivery;
use App\Models\DeliveryTier;

// Unit tests build models in memory: no application, no database.
function tier(int $minCents, int $costCents): DeliveryTier
{
    return new DeliveryTier(['min_order_total' => Money::ofCents($minCents), 'cost' => Money::ofCents($costCents)]);
}

function briefTiers(): array
{
    return [tier(0, 495), tier(5000, 295), tier(9000, 0)];
}

it('charges by the order value, using the brief\'s tiers', function (int $orderValue, int $expectedCost) {
    $delivery = new TieredDelivery(briefTiers());

    expect($delivery->costFor(Money::ofCents($orderValue))->cents)->toBe($expectedCost);
})->with([
    'nothing yet' => [0, 495],
    'just under $50' => [4999, 495],
    'exactly $50' => [5000, 295],
    'just under $90' => [8999, 295],
    'exactly $90' => [9000, 0],
    'well over $90' => [100000, 0],
]);

it('does not depend on the order the tiers are given in', function () {
    $delivery = new TieredDelivery([tier(9000, 0), tier(0, 495), tier(5000, 295)]);

    expect($delivery->costFor(Money::ofCents(6000))->cents)->toBe(295);
});

it('refuses tiers that leave small orders without a delivery price', function () {
    new TieredDelivery([tier(5000, 295), tier(9000, 0)]);
})->throws(InvalidArgumentException::class, 'starting at $0.00');

it('refuses an empty list of tiers', function () {
    new TieredDelivery([]);
})->throws(InvalidArgumentException::class);
