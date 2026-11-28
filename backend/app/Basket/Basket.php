<?php

declare(strict_types=1);

namespace App\Basket;

use App\Models\Product;
use InvalidArgumentException;

/**
 * The basket from the brief: created with the product catalogue, the delivery rule and the offers;
 * add() takes a product code; total() returns what the shopper pays, including offers and delivery.
 *
 * Delivery and offers are strategies (DeliveryRule, OfferRule), so the Basket never changes when
 * they do. All amounts are Money in whole cents.
 */
final class Basket
{
    /** @var array<string, Product> the catalogue, by product code */
    private readonly array $products;

    /** @var list<OfferRule> */
    private readonly array $offers;

    /** @var array<string, int> product code => quantity */
    private array $quantities = [];

    /** @param  iterable<Product>  $products */
    public function __construct(iterable $products, private readonly DeliveryRule $delivery, OfferRule ...$offers)
    {
        $byCode = [];
        foreach ($products as $product) {
            $byCode[$product->code] = $product;
        }

        $this->products = $byCode;
        $this->offers = array_values($offers);
    }

    public function add(string $code): void
    {
        if (! isset($this->products[$code])) {
            throw new InvalidArgumentException("Unknown product code: {$code}");
        }

        $this->quantities[$code] = ($this->quantities[$code] ?? 0) + 1;
    }

    /** @return list<array{product: Product, quantity: int}> one line per product, sorted by code */
    public function lines(): array
    {
        $quantities = $this->quantities;
        ksort($quantities);

        return array_map(
            fn (string $code, int $quantity) => ['product' => $this->products[$code], 'quantity' => $quantity],
            array_keys($quantities),
            $quantities,
        );
    }

    public function subtotal(): Money
    {
        return array_reduce(
            $this->lines(),
            fn (Money $sum, array $line) => $sum->add($line['product']->price->times($line['quantity'])),
            Money::zero(),
        );
    }

    /** @return list<array{name: string, amount: Money}> the offers that took something off */
    public function discounts(): array
    {
        $applied = [];
        foreach ($this->offers as $offer) {
            $amount = $offer->discount($this->quantities);
            if ($amount->cents > 0) {
                $applied[] = ['name' => $offer->name(), 'amount' => $amount];
            }
        }

        return $applied;
    }

    public function discount(): Money
    {
        return array_reduce($this->discounts(), fn (Money $sum, array $d) => $sum->add($d['amount']), Money::zero());
    }

    /** Charged on the value after discounts; nothing to deliver means no charge (decision D20). */
    public function delivery(): Money
    {
        if ($this->quantities === []) {
            return Money::zero();
        }

        return $this->delivery->costFor($this->subtotal()->subtract($this->discount()));
    }

    public function total(): Money
    {
        return $this->subtotal()->subtract($this->discount())->add($this->delivery());
    }
}
