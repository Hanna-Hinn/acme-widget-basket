<?php

use App\Basket\BuyOneGetOneDiscounted;
use App\Basket\Money;
use App\Models\Product;

function redWidget(): Product
{
    return new Product(['code' => 'R01', 'name' => 'Red Widget', 'price' => Money::ofCents(3295)]);
}

function secondRedHalfPrice(): BuyOneGetOneDiscounted
{
    return new BuyOneGetOneDiscounted(redWidget(), 50, 'Red Widget: buy one, get the second half price');
}

// Rounded once per offer, not per item (decision D8): see docs/design/05-basket-logic.md.
it('takes the second of each pair half price', function (int $reds, int $expectedDiscount) {
    expect(secondRedHalfPrice()->discount(['R01' => $reds])->cents)->toBe($expectedDiscount);
})->with([
    'no reds' => [0, 0],
    '1 red: no pair yet' => [1, 0],
    '2 reds: 1 pair (1647.5 → shopper pays 1647)' => [2, 1648],
    '3 reds: still 1 pair' => [3, 1648],
    '4 reds: 2 pairs (3295 exactly, no lost cent)' => [4, 3295],
    '5 reds: still 2 pairs' => [5, 3295],
    '6 reds: 3 pairs (4942.5 → shopper pays 4942)' => [6, 4943],
]);

it('gives nothing when its product is not in the basket', function () {
    expect(secondRedHalfPrice()->discount(['G01' => 4, 'B01' => 2])->cents)->toBe(0);
});

it('ignores other products in the basket', function () {
    expect(secondRedHalfPrice()->discount(['R01' => 2, 'G01' => 5])->cents)->toBe(1648);
});

it('makes the second item free at 100%', function () {
    $offer = new BuyOneGetOneDiscounted(redWidget(), 100, 'Buy one, get one free');

    expect($offer->discount(['R01' => 2])->cents)->toBe(3295);
});

it('has a name for the receipt', function () {
    expect(secondRedHalfPrice()->name())->toBe('Red Widget: buy one, get the second half price');
});

it('refuses a percentage outside 1–100', function (int $percent) {
    new BuyOneGetOneDiscounted(redWidget(), $percent, 'Broken offer');
})->with([0, 101, -50])->throws(InvalidArgumentException::class);
