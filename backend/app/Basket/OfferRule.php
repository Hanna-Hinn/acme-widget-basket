<?php

declare(strict_types=1);

namespace App\Basket;

/**
 * A special offer (strategy pattern: the Basket asks every offer how much it takes off,
 * without knowing what kind of offer it is).
 */
interface OfferRule
{
    /** Shown to the shopper on the receipt, e.g. "Red Widget: buy one, get the second half price". */
    public function name(): string;

    /**
     * @param  array<string, int>  $quantities  product code => quantity in the basket
     * @return Money the amount taken off (zero when the offer doesn't apply)
     */
    public function discount(array $quantities): Money;
}
