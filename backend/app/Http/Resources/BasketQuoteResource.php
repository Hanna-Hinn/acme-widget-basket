<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Basket\Basket;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A priced basket. The Basket calculates in whole cents; amounts become dollar strings only here.
 *
 * @property Basket $resource
 */
final class BasketQuoteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $basket = $this->resource;

        return [
            'lines' => array_map(fn (array $line) => [
                'code' => $line['product']->code,
                'name' => $line['product']->name,
                'quantity' => $line['quantity'],
                'unit_price' => $line['product']->price->toDollars(),
                'line_total' => $line['product']->price->times($line['quantity'])->toDollars(),
            ], $basket->lines()),
            'discounts' => array_map(fn (array $discount) => [
                'name' => $discount['name'],
                'amount' => $discount['amount']->toDollars(),
            ], $basket->discounts()),
            'subtotal' => $basket->subtotal()->toDollars(),
            'discount' => $basket->discount()->toDollars(),
            'delivery' => $basket->delivery()->toDollars(),
            'total' => $basket->total()->toDollars(),
        ];
    }
}
