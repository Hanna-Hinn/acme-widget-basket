<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\DeliveryTier;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin DeliveryTier */
final class DeliveryTierResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'min_order_total' => $this->min_order_total->toDollars(),
            'cost' => $this->cost->toDollars(),
        ];
    }
}
