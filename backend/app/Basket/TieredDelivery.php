<?php

declare(strict_types=1);

namespace App\Basket;

use App\Models\DeliveryTier;
use InvalidArgumentException;
use LogicException;

/**
 * Delivery priced by order value, from the delivery_tiers rows:
 * each tier says "orders worth at least min_order_total pay cost".
 */
final class TieredDelivery implements DeliveryRule
{
    /** @var list<DeliveryTier> highest minimum first */
    private readonly array $tiers;

    /** @param  iterable<DeliveryTier>  $tiers */
    public function __construct(iterable $tiers)
    {
        $tiers = [...$tiers];
        usort($tiers, fn (DeliveryTier $a, DeliveryTier $b) => $b->min_order_total->cents <=> $a->min_order_total->cents);

        // Without a tier from $0, small orders would have no delivery price: fail loudly instead of charging nothing.
        if ($tiers === [] || end($tiers)->min_order_total->cents !== 0) {
            throw new InvalidArgumentException('Delivery tiers must include one starting at $0.00.');
        }

        $this->tiers = $tiers;
    }

    public function costFor(Money $orderValue): Money
    {
        foreach ($this->tiers as $tier) {
            if ($orderValue->isAtLeast($tier->min_order_total)) {
                return $tier->cost;
            }
        }

        throw new LogicException('No delivery tier matched, although the constructor guarantees one from $0.00.');
    }
}
