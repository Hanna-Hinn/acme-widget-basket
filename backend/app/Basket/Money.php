<?php

declare(strict_types=1);

namespace App\Basket;

use InvalidArgumentException;

/**
 * An amount of money in whole cents. Immutable; never negative.
 *
 * All arithmetic is on integers, so 0.1 + 0.2 problems cannot happen. Floats appear only in
 * ofDollars(), when reading a dollar amount, and are rounded to the nearest cent straight away.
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
     * Always ROUNDS to the nearest cent: most dollar amounts aren't exact in floating point
     * (1.15 × 100 = 114.99999999999999), so a plain integer cast would lose a cent.
     */
    public static function ofDollars(string|int|float $dollars): self
    {
        if (! is_numeric($dollars)) {
            throw new InvalidArgumentException("Not a dollar amount: {$dollars}.");
        }

        return new self((int) round((float) $dollars * 100));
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
     * The only place a price is rounded (ofDollars() only undoes floating-point noise). It rounds
     * down because the brief's expected totals require it: half of $32.95 must be charged as
     * $16.47, not $16.48 (see docs/design/01-assignment.md, rule 2, and decision D8).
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
