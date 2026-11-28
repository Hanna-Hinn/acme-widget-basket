<?php

declare(strict_types=1);

namespace App\Basket;

use InvalidArgumentException;

/**
 * An amount of money in whole cents. Immutable; never negative.
 *
 * All arithmetic is on integers, so 0.1 + 0.2 problems cannot happen. Dollar amounts are converted
 * only at the edges (ofDollars() / toDollars()), by reading and writing text — never by float maths.
 */
final readonly class Money
{
    private function __construct(public int $cents)
    {
        if ($cents < 0) {
            throw new InvalidArgumentException("Money cannot be negative, got {$cents} cents.");
        }
    }

    public static function ofCents(int $cents): self
    {
        return new self($cents);
    }

    /**
     * A dollar amount such as "32.95" (how the database stores money and the API sends it).
     *
     * Read as text, digit by digit, so no floating-point arithmetic is involved: 1.15 × 100 is
     * 114.99999999999999 in floating point, but "1.15" is simply 1 dollar and 15 cents. Money is
     * precise to the cent, so more than two decimal places is refused rather than guessed at.
     */
    public static function ofDollars(string|int|float $dollars): self
    {
        $text = is_float($dollars) ? self::floatToText($dollars) : (string) $dollars;

        // \z, not $: "$" would also accept a trailing newline.
        if (preg_match('/^(\d+)(?:\.(\d+))?\z/', $text, $parts) !== 1) {
            throw new InvalidArgumentException("Not a dollar amount: '{$text}'.");
        }

        $fraction = $parts[2] ?? '';
        if (strlen($fraction) > 2) {
            throw new InvalidArgumentException("A dollar amount has at most two decimal places, got '{$text}'.");
        }

        return new self((int) $parts[1] * 100 + (int) str_pad($fraction, 2, '0'));
    }

    /**
     * A float (SQLite returns decimal columns as floats) written as text with two decimals, e.g.
     * 32.95 → "32.95". `(string) $float` can't be used: its digits depend on PHP's `precision`
     * setting (with 17 it gives "32.950000000000003").
     *
     * A float is only ever *close* to a decimal amount (0.1 + 0.2 is 0.30000000000000004), so it
     * counts as a whole number of cents if it is within a millionth of a cent of one; anything
     * further away really has more than two decimals (1.005 is 100.4999… cents) and is refused.
     */
    private static function floatToText(float $dollars): string
    {
        $cents = $dollars * 100;

        if (abs($cents - round($cents)) > 1e-6) {
            throw new InvalidArgumentException("A dollar amount has at most two decimal places, got {$dollars}.");
        }

        return sprintf('%.2F', $dollars);   // F: always a dot, whatever the locale
    }

    public static function zero(): self
    {
        return new self(0);
    }

    public function add(Money $other): self
    {
        return new self($this->cents + $other->cents);
    }

    public function subtract(Money $other): self
    {
        return new self($this->cents - $other->cents);
    }

    public function times(int $quantity): self
    {
        if ($quantity < 0) {
            throw new InvalidArgumentException("Quantity cannot be negative, got {$quantity}.");
        }

        return new self($this->cents * $quantity);
    }

    /**
     * The given percentage of this amount, rounded DOWN to the whole cent.
     *
     * The only place a price is rounded. It rounds down because the brief's expected totals require
     * it: half of $32.95 must be charged as $16.47, not $16.48 (see docs/design/01-assignment.md,
     * rule 2, and decision D8).
     */
    public function percentage(int $percent): self
    {
        if ($percent < 0 || $percent > 100) {
            throw new InvalidArgumentException("Percentage must be between 0 and 100, got {$percent}.");
        }

        return new self(intdiv($this->cents * $percent, 100));
    }

    public function isAtLeast(Money $other): bool
    {
        return $this->cents >= $other->cents;
    }

    /** The amount in dollars with exactly two decimals, e.g. "32.95", "2.90", "0.00". */
    public function toDollars(): string
    {
        return sprintf('%d.%02d', intdiv($this->cents, 100), $this->cents % 100);
    }
}
