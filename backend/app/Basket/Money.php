<?php

declare(strict_types=1);

namespace App\Basket;

use InvalidArgumentException;

/**
 * An amount of money in whole cents. Immutable; never negative.
 *
 * Integers only — no floats anywhere — so 0.1 + 0.2 problems cannot happen.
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
     * This is the only place in the project that rounds. It rounds down because the brief's
     * expected totals require it: half of $32.95 must be charged as $16.47, not $16.48
     * (see docs/design/01-assignment.md, rule 2, and decision D8).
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
}
