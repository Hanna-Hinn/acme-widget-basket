<?php

use App\Basket\Basket;
use App\Basket\BuyOneGetOneDiscounted;
use App\Basket\DeliveryRule;
use App\Basket\Money;
use App\Basket\OfferRule;
use App\Basket\TieredDelivery;
use App\Models\DeliveryTier;
use App\Models\Product;

// The brief's catalogue, delivery rules and offer, built in memory (no database).
function catalogue(): array
{
    return [
        new Product(['code' => 'R01', 'name' => 'Red Widget', 'price' => Money::ofCents(3295)]),
        new Product(['code' => 'G01', 'name' => 'Green Widget', 'price' => Money::ofCents(2495)]),
        new Product(['code' => 'B01', 'name' => 'Blue Widget', 'price' => Money::ofCents(795)]),
    ];
}

function briefBasket(): Basket
{
    $tiers = array_map(
        fn (array $t) => new DeliveryTier(['min_order_total' => Money::ofCents($t[0]), 'cost' => Money::ofCents($t[1])]),
        [[0, 495], [5000, 295], [9000, 0]],
    );
    $products = catalogue();

    return new Basket(
        $products,
        new TieredDelivery($tiers),
        new BuyOneGetOneDiscounted($products[0], 50, 'Red Widget: buy one, get the second half price'),
    );
}

function basketWith(array $codes): Basket
{
    $basket = briefBasket();
    foreach ($codes as $code) {
        $basket->add($code);
    }

    return $basket;
}

// THE example baskets from the brief.
it('prices the brief\'s example baskets', function (array $codes, int $expectedTotal) {
    expect(basketWith($codes)->total()->cents)->toBe($expectedTotal);
})->with([
    'B01, G01 → $37.85' => [['B01', 'G01'], 3785],
    'R01, R01 → $54.37' => [['R01', 'R01'], 5437],
    'R01, G01 → $60.85' => [['R01', 'G01'], 6085],
    'B01, B01, R01, R01, R01 → $98.27' => [['B01', 'B01', 'R01', 'R01', 'R01'], 9827],
]);

it('breaks a total down into subtotal, discount and delivery', function () {
    $basket = basketWith(['R01', 'R01']);

    expect($basket->subtotal()->cents)->toBe(6590)
        ->and($basket->discount()->cents)->toBe(1648)
        ->and($basket->delivery()->cents)->toBe(495)   // $49.42 after the discount is under $50
        ->and($basket->total()->cents)->toBe(5437);
});

it('lists each product once with its quantity, sorted by code', function () {
    $lines = basketWith(['R01', 'B01', 'R01'])->lines();

    expect(array_map(fn (array $l) => [$l['product']->code, $l['quantity']], $lines))
        ->toBe([['B01', 1], ['R01', 2]]);
});

it('lists the offers that applied, with their amounts', function () {
    $discounts = basketWith(['R01', 'R01'])->discounts();

    expect(array_map(fn (array $d) => [$d['name'], $d['amount']->cents], $discounts))
        ->toBe([['Red Widget: buy one, get the second half price', 1648]]);
});

it('lists no discounts when no offer applies', function () {
    expect(basketWith(['R01', 'G01'])->discounts())->toBe([]);
});

it('costs nothing when empty, not even delivery', function () {
    $basket = briefBasket();

    expect($basket->total()->cents)->toBe(0)
        ->and($basket->delivery()->cents)->toBe(0)
        ->and($basket->lines())->toBe([]);
});

it('gives the same total whatever order items are added in', function () {
    expect(basketWith(['R01', 'B01', 'R01', 'B01', 'R01'])->total()->cents)
        ->toBe(basketWith(['B01', 'B01', 'R01', 'R01', 'R01'])->total()->cents);
});

it('refuses a product code that is not in the catalogue', function () {
    briefBasket()->add('X99');
})->throws(InvalidArgumentException::class, 'Unknown product code: X99');

// Strategies are swappable: the basket's own arithmetic works with any delivery rule and any offer.
it('works with any delivery rule and any offer', function () {
    $flatFive = new class implements DeliveryRule
    {
        public function costFor(Money $orderValue): Money
        {
            return Money::ofCents(500);
        }
    };
    $dollarOff = new class implements OfferRule
    {
        public function name(): string
        {
            return '$1 off everything';
        }

        public function discount(array $quantities): Money
        {
            return Money::ofCents(100);
        }
    };

    $basket = new Basket(catalogue(), $flatFive, $dollarOff);
    $basket->add('G01');

    expect($basket->total()->cents)->toBe(2495 - 100 + 500);
});
