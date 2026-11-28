<?php

declare(strict_types=1);

namespace App\Casts;

use App\Basket\Money;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;
use InvalidArgumentException;

/**
 * Integer cents in the database ⇄ Money in PHP, so code never handles raw cents by accident.
 *
 * @implements CastsAttributes<Money, Money|int>
 */
final class MoneyCast implements CastsAttributes
{
    public function get(Model $model, string $key, mixed $value, array $attributes): ?Money
    {
        return $value === null ? null : Money::ofCents((int) $value);
    }

    public function set(Model $model, string $key, mixed $value, array $attributes): ?int
    {
        return match (true) {
            $value === null => null,
            $value instanceof Money => $value->cents,
            is_int($value) => Money::ofCents($value)->cents,   // convenient in seeders; still rejects negatives
            default => throw new InvalidArgumentException("{$key} must be Money or integer cents."),
        };
    }
}
