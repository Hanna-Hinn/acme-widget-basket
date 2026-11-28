<?php

declare(strict_types=1);

namespace App\Basket;

use App\Enums\OfferType;
use App\Models\DeliveryTier;
use App\Models\Offer;
use App\Models\Product;

/**
 * Builds a fresh Basket from what is in the database right now: the catalogue, the delivery tiers
 * and the ACTIVE offers. The only basket class that reads the database, so Basket and the rules
 * stay testable without one.
 */
final class BasketFactory
{
    public function make(): Basket
    {
        $offers = Offer::active()->with('product')->get()
            ->map(fn (Offer $offer) => $this->ruleFor($offer))
            ->all();

        return new Basket(Product::all(), new TieredDelivery(DeliveryTier::all()), ...$offers);
    }

    /** One match arm per OfferType: adding a kind of offer means one new class and one line here. */
    private function ruleFor(Offer $offer): OfferRule
    {
        return match ($offer->type) {
            OfferType::BuyOneGetOneDiscounted => new BuyOneGetOneDiscounted(
                $offer->product,
                $offer->discount_percent,
                $offer->name,
            ),
        };
    }
}
