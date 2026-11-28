<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * The kinds of special offer the shop supports. Stored in offers.type.
 *
 * Adding a kind: add a case here, write its OfferRule class, and add one match arm in
 * BasketFactory (see docs/design/05-basket-logic.md → "Adding a new kind of offer").
 */
enum OfferType: string
{
    /** Buy one, get the next one discount_percent% off — e.g. "second red widget half price". */
    case BuyOneGetOneDiscounted = 'buy_one_get_one_discounted';
}
