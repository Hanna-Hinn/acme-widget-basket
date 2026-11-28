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

it('is immutable', function () {
    $price = Money::ofCents(3295);
    $price->add(Money::ofCents(100));

    expect($price->cents)->toBe(3295);
});
