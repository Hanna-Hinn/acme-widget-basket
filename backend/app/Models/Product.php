<?php

declare(strict_types=1);

namespace App\Models;

use App\Basket\Money;
use App\Casts\MoneyCast;
use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property string $code
 * @property string $name
 * @property Money $price
 */
final class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory;

    // $fillable (not $guarded) so models can be built in memory in unit tests without a database.
    protected $fillable = ['code', 'name', 'price'];

    protected function casts(): array
    {
        return ['price' => MoneyCast::class];
    }

    /** @return HasMany<Offer, $this> */
    public function offers(): HasMany
    {
        return $this->hasMany(Offer::class);
    }
}
