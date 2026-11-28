<?php

use App\Basket\Money;

it('holds an amount in whole cents', function () {
    expect(Money::ofCents(3295)->cents)->toBe(3295);
});

it('has a zero amount', function () {
    expect(Money::zero()->cents)->toBe(0);
});

it('refuses negative amounts', function () {
    Money::ofCents(-1);
})->throws(InvalidArgumentException::class);

it('adds and subtracts', function () {
    $a = Money::ofCents(3295);
    $b = Money::ofCents(795);

    expect($a->add($b)->cents)->toBe(4090)
        ->and($a->subtract($b)->cents)->toBe(2500);
});

it('refuses a subtraction that would go below zero', function () {
    Money::ofCents(795)->subtract(Money::ofCents(3295));
})->throws(InvalidArgumentException::class);

it('multiplies by a quantity', function () {
    expect(Money::ofCents(3295)->times(3)->cents)->toBe(9885);
});

it('refuses a negative quantity', function () {
    Money::ofCents(3295)->times(-1);
})->throws(InvalidArgumentException::class);

it('takes a percentage, rounding down to the whole cent', function (int $cents, int $percent, int $expected) {
    expect(Money::ofCents($cents)->percentage($percent)->cents)->toBe($expected);
})->with([
    'half of $32.95 rounds down' => [3295, 50, 1647],
    'half of 2 × $32.95 is exact' => [6590, 50, 3295],
    'half of 3 × $32.95 rounds down' => [9885, 50, 4942],
    '100% is the full amount' => [3295, 100, 3295],
    '0% is nothing' => [3295, 0, 0],
]);

it('refuses a percentage outside 0–100', function (int $percent) {
    Money::ofCents(3295)->percentage($percent);
})->with([-1, 101])->throws(InvalidArgumentException::class);

it('compares amounts', function () {
    $fifty = Money::ofCents(5000);

    expect(Money::ofCents(5000)->isAtLeast($fifty))->toBeTrue()
        ->and(Money::ofCents(4999)->isAtLeast($fifty))->toBeFalse();
});

// Dollars are how money is stored in the database and sent by the API (decisions D33, D34).
it('formats as a dollar string with exactly two decimals', function (int $cents, string $dollars) {
    expect(Money::ofCents($cents)->toDollars())->toBe($dollars);
})->with([
    [3295, '32.95'],
    [290, '2.90'],
    [5000, '50.00'],
    [0, '0.00'],
    [5, '0.05'],
    [123456, '1234.56'],
]);

// Floating point can't hold most dollar amounts exactly (1.15 × 100 = 114.99999999999999),
// so reading dollars must ROUND to the nearest cent, never truncate.
it('reads a dollar amount, rounding to the nearest cent', function (string|int|float $dollars, int $cents) {
    expect(Money::ofDollars($dollars)->cents)->toBe($cents);
})->with([
    'string "32.95"' => ['32.95', 3295],
    'float 1.15' => [1.15, 115],
    'float 4.95' => [4.95, 495],
    'float 0.29' => [0.29, 29],
    'whole dollars 50' => [50, 5000],
]);

it('refuses a dollar amount that is not a number', function () {
    Money::ofDollars('12,50');
})->throws(InvalidArgumentException::class);

it('is immutable', function () {
    $price = Money::ofCents(3295);
    $price->add(Money::ofCents(100));

    expect($price->cents)->toBe(3295);
});
