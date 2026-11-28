<?php

declare(strict_types=1);

namespace App\Casts;

use App\Basket\Money;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;
use InvalidArgumentException;

/**
 * Dollars in the database (e.g. 32.95, readable in any DB tool) ⇄ Money in whole cents in PHP.
 *
 * All arithmetic happens in whole cents, so the conversion happens only here, at the database
 * boundary, and always ROUNDS to the nearest cent: in floating point 1.15 × 100 is
 * 114.99999999999999, which a plain (int) cast would truncate to 114.
 *
 * @implements CastsAttributes<Money, Money|int|float|string>
 */
final class MoneyCast implements CastsAttributes
{
    public function get(Model $model, string $key, mixed $value, array $attributes): ?Money
    {
        return $value === null ? null : self::fromDollars($value, $key);
    }

    /** Accepts Money, or a dollar amount such as 32.95 or '32.95' (handy in seeders). */
    public function set(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        if ($value === null) {
            return null;
        }

        $money = $value instanceof Money ? $value : self::fromDollars($value, $key);

        return number_format($money->cents / 100, 2, '.', '');   // e.g. "32.95"
    }

    private static function fromDollars(mixed $dollars, string $key): Money
    {
        if (! is_numeric($dollars)) {
            throw new InvalidArgumentException("{$key} must be Money or a dollar amount.");
        }

        return Money::ofCents((int) round((float) $dollars * 100));
    }
}
