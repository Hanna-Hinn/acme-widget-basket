<?php

declare(strict_types=1);

namespace App\Basket;

/**
 * How much delivery costs for an order (strategy pattern: the Basket doesn't know which rule it has).
 */
interface DeliveryRule
{
    /** @param  Money  $orderValue  the order's value after discounts */
    public function costFor(Money $orderValue): Money;
}
