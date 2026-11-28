<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Offer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * For display only (badges in the UI). Prices always come from the quote endpoint.
 *
 * @mixin Offer
 */
final class OfferResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'name' => $this->name,
            'type' => $this->type->value,
            'product_code' => $this->product->code,
            'discount_percent' => $this->discount_percent,
        ];
    }
}
