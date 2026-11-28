<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class ProductController extends Controller
{
    /** GET /api/products */
    public function index(): AnonymousResourceCollection
    {
        return ProductResource::collection(Product::orderBy('name')->get());
    }
}
