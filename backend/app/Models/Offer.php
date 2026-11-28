<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\OfferType;
use Database\Factories\OfferFactory;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property string $name
 * @property OfferType $type
 * @property int $product_id
 * @property int $discount_percent
 * @property bool $is_active
 */
final class Offer extends Model
{
    /** @use HasFactory<OfferFactory> */
    use HasFactory;

    protected $fillable = ['name', 'type', 'product_id', 'discount_percent', 'is_active'];

    protected function casts(): array
    {
        return [
            'type' => OfferType::class,
            'discount_percent' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /** @return BelongsTo<Product, $this> */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /** Only offers that are switched on: Offer::active()->get(). */
    #[Scope]
    protected function active(Builder $query): void
    {
        $query->where('is_active', true);
    }
}
