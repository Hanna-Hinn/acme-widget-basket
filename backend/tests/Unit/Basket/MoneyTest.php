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
// Read as text, so no floating-point arithmetic touches the amount (1.15 × 100 is 114.99999999999999).
it('reads a dollar amount exactly', function (string|int|float $dollars, int $cents) {
    expect(Money::ofDollars($dollars)->cents)->toBe($cents);
})->with([
    'string "32.95"' => ['32.95', 3295],
    'string "2.9"' => ['2.9', 290],
    'float 1.15' => [1.15, 115],
    'float 4.95' => [4.95, 495],
    'float 0.29' => [0.29, 29],
    'float 0.1 + 0.2' => [0.1 + 0.2, 30],
    'whole dollars 50' => [50, 5000],
]);

// Money is precise to the cent: an amount with more decimals can't be stored as entered, and guessing
// how to round it (float noise made 4.955 → 496 but 1.005 → 100) would hide a data error.
it('refuses an amount with more than two decimal places', function (string|float $dollars) {
    Money::ofDollars($dollars);
})->with(['4.955', '1.005', 1.005, '0.001'])->throws(InvalidArgumentException::class, 'at most two decimal places');

it('refuses a dollar amount that is not a number', function (string $dollars) {
    Money::ofDollars($dollars);
})->with(['12,50', '', 'abc', '1e3', '-1.00', "32.95\n"])->throws(InvalidArgumentException::class);

// SQLite returns decimal columns as floats. Turning a float into text must not depend on PHP's
// `precision` setting: with precision=17, (string) 32.95 is "32.950000000000003".
it('reads a float the same way whatever PHP\'s precision setting is', function () {
    $original = ini_get('precision');
    ini_set('precision', '17');

    try {
        expect(Money::ofDollars(32.95)->cents)->toBe(3295)
            ->and(Money::ofDollars(1.15)->cents)->toBe(115)
            ->and(Money::ofDollars(0.1 + 0.2)->cents)->toBe(30);
    } finally {
        ini_set('precision', $original);
    }
});

it('gives back exactly the cents it was given, for every amount up to $10,000', function () {
    for ($cents = 0; $cents <= 1_000_000; $cents++) {
        $dollars = Money::ofCents($cents)->toDollars();
        if (Money::ofDollars((float) $dollars)->cents !== $cents) {   // as SQLite returns it
            $this->fail("Round trip failed for {$cents} cents");
        }
    }
    expect(true)->toBeTrue();
});

it('is immutable', function () {
    $price = Money::ofCents(3295);
    $price->add(Money::ofCents(100));

    expect($price->cents)->toBe(3295);
});
