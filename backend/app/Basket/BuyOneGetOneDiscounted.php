<?php

declare(strict_types=1);

namespace App\Basket;

use App\Models\Product;
use InvalidArgumentException;

/**
 * "Buy one, get the second X% off", repeated for every pair: 4 red widgets = 2 at the reduced price.
 */
final readonly class BuyOneGetOneDiscounted implements OfferRule
{
    public function __construct(
        private Product $product,
        private int $percentOff,
        private string $name,
    ) {
        // SQLite doesn't enforce ranges, so a bad offers row is caught here.
        if ($percentOff < 1 || $percentOff > 100) {
            throw new InvalidArgumentException("Offer discount must be between 1 and 100%, got {$percentOff}%.");
        }
    }

    public function name(): string
    {
        return $this->name;
    }

    public function discount(array $quantities): Money
    {
        // Looked up by code: the basket's products and this offer's product are different objects for the same row.
        $pairs = intdiv($quantities[$this->product->code] ?? 0, 2);

        $discountedItems = $this->product->price->times($pairs);

        // What the shopper pays for the discounted items, rounded down ONCE for the whole offer (decision D8):
        // half of $32.95 is $16.475, and the brief's $54.37 means the shopper pays $16.47.
        $shopperPays = $discountedItems->percentage(100 - $this->percentOff);

        return $discountedItems->subtract($shopperPays);
    }
}
