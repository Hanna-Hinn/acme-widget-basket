<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Resources\DeliveryTierResource;
use App\Models\DeliveryTier;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class DeliveryTierController extends Controller
{
    /** GET /api/delivery-tiers */
    public function index(): AnonymousResourceCollection
    {
        return DeliveryTierResource::collection(DeliveryTier::orderBy('min_order_total')->get());
    }
}
