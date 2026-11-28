<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Basket\BasketFactory;
use App\Http\Requests\QuoteBasketRequest;
use App\Http\Resources\BasketQuoteResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

final class BasketQuoteController extends Controller
{
    /** POST /api/basket/quote — the brief's Basket over HTTP: build it, add() each code, return the total. */
    public function __invoke(QuoteBasketRequest $request, BasketFactory $baskets): JsonResponse
    {
        $startedAt = hrtime(true);

        $basket = $baskets->make();
        foreach ($request->codes() as $code) {
            $basket->add($code);
        }

        // Priced once: the same data is logged and returned.
        $data = (new BasketQuoteResource($basket))->resolve($request);

        Log::info('basket.quoted', [
            'codes' => $request->codes(),
            'line_count' => count($data['lines']),
            'subtotal' => $data['subtotal'],
            'discounts' => $data['discounts'],
            'discount' => $data['discount'],
            'delivery' => $data['delivery'],
            'total' => $data['total'],
            'duration_ms' => intdiv(hrtime(true) - $startedAt, 1_000_000),
        ]);

        return response()->json(['data' => $data]);
    }
}
