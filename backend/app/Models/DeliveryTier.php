<?php

declare(strict_types=1);

namespace App\Models;

use App\Basket\Money;
use App\Casts\MoneyCast;
use Database\Factories\DeliveryTierFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * "Orders worth at least min_order_total pay cost for delivery."
 *
 * @property Money $min_order_total
 * @property Money $cost
 */
final class DeliveryTier extends Model
{
    /** @use HasFactory<DeliveryTierFactory> */
    use HasFactory;

    protected $fillable = ['min_order_total', 'cost'];

    protected function casts(): array
    {
        return [
            'min_order_total' => MoneyCast::class,
            'cost' => MoneyCast::class,
        ];
    }
}
