<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\Product;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

/** POST /api/basket/quote — { "codes": ["R01", "R01"] }, one entry per item. */
final class QuoteBasketRequest extends FormRequest
{
    /** A basket holds at most this many items (the UI enforces the same limit). */
    private const MAX_ITEMS = 100;

    public function rules(): array
    {
        $rules = [
            // `present`, not `required`: an empty basket is a valid question (it costs $0.00).
            // `list`, not just `array`: {"a": "R01"} is an object, not one entry per item.
            'codes' => ['present', 'list', 'max:'.self::MAX_ITEMS],
        ];

        // Check each code only when the list is a sensible size. Laravel expands `codes.*` for every
        // item before any rule runs, so a list of 200,000 codes would run PHP out of memory; an
        // oversized list is refused by `max` alone.
        $codes = $this->input('codes');
        if (is_array($codes) && count($codes) <= self::MAX_ITEMS) {
            // bail + max:16 first: an overlong "code" is refused without being echoed back or logged.
            // Then one query for all known codes (Rule::in), instead of one `exists` query per code.
            $rules['codes.*'] = ['bail', 'required', 'string', 'max:16', Rule::in(Product::pluck('code')->all())];
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'codes.max' => 'A basket can hold at most 100 items.',
            'codes.*.in' => 'Unknown product code: :input.',
        ];
    }

    /** @return list<string> */
    public function codes(): array
    {
        return $this->validated('codes');
    }

    protected function failedValidation(Validator $validator): void
    {
        Log::notice('basket.rejected', ['errors' => $validator->errors()->toArray()]);

        parent::failedValidation($validator);
    }
}
