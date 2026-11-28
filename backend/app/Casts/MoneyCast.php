<?php

declare(strict_types=1);

namespace App\Casts;

use App\Basket\Money;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;

/**
 * Dollars in the database (e.g. 32.95, readable in any DB tool) ⇄ Money in whole cents in PHP.
 *
 * The conversion itself lives in Money::ofDollars() / toDollars(), which read and write text — no
 * float maths — so every calculation after this point is exact integer arithmetic (decision D33).
 *
 * @implements CastsAttributes<Money, Money|int|float|string>
 */
final class MoneyCast implements CastsAttributes
{
    public function get(Model $model, string $key, mixed $value, array $attributes): ?Money
    {
        return $value === null ? null : Money::ofDollars($value);
    }

    /** Accepts Money, or a dollar amount such as 32.95 or '32.95' (handy in seeders). */
    public function set(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        if ($value === null) {
            return null;
        }

        return ($value instanceof Money ? $value : Money::ofDollars($value))->toDollars();
    }
}
