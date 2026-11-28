<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Resources\OfferResource;
use App\Models\Offer;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class OfferController extends Controller
{
    /** GET /api/offers — active offers only. */
    public function index(): AnonymousResourceCollection
    {
        return OfferResource::collection(Offer::active()->with('product')->orderBy('id')->get());
    }
}
