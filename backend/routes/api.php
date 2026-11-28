<?php

use App\Http\Controllers\BasketQuoteController;
use App\Http\Controllers\DeliveryTierController;
use App\Http\Controllers\OfferController;
use App\Http\Controllers\ProductController;
use Illuminate\Support\Facades\Route;

// See docs/design/06-api.md. All routes are prefixed with /api.

// Reads: one kind of data each.
Route::get('/products', [ProductController::class, 'index']);
Route::get('/delivery-tiers', [DeliveryTierController::class, 'index']);
Route::get('/offers', [OfferController::class, 'index']);

// The calculation: price a basket.
Route::post('/basket/quote', BasketQuoteController::class);
