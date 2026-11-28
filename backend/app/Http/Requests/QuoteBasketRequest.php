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
    public function rules(): array
    {
        return [
            // `present`, not `required`: an empty basket is a valid question (it costs $0.00).
            // `list`, not just `array`: {"a": "R01"} is an object, not one entry per item.
            'codes' => ['present', 'list', 'max:100'],
            // One query for all known codes (Rule::in), instead of one `exists` query per code.
            'codes.*' => ['required', 'string', Rule::in(Product::pluck('code')->all())],
        ];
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
