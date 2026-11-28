<?php

use App\Models\DeliveryTier;
use App\Models\Offer;
use App\Models\Product;
use Illuminate\Testing\TestResponse;

beforeEach(fn () => $this->seed());

function quote(array $codes): TestResponse
{
    return test()->postJson('/api/basket/quote', ['codes' => $codes]);
}

it('prices the brief\'s example baskets', function (array $codes, string $total) {
    quote($codes)->assertOk()->assertJsonPath('data.total', $total);
})->with([
    'B01, G01' => [['B01', 'G01'], '37.85'],
    'R01, R01' => [['R01', 'R01'], '54.37'],
    'R01, G01' => [['R01', 'G01'], '60.85'],
    'B01, B01, R01, R01, R01' => [['B01', 'B01', 'R01', 'R01', 'R01'], '98.27'],
]);

it('returns the full breakdown in dollars', function () {
    quote(['R01', 'R01'])
        ->assertOk()
        ->assertExactJson(['data' => [
            'lines' => [
                ['code' => 'R01', 'name' => 'Red Widget', 'quantity' => 2, 'unit_price' => '32.95', 'line_total' => '65.90'],
            ],
            'discounts' => [
                ['name' => 'Red Widget: buy one, get the second half price', 'amount' => '16.48'],
            ],
            'subtotal' => '65.90',
            'discount' => '16.48',
            'delivery' => '4.95',
            'total' => '54.37',
        ]]);
});

it('prices an empty basket at zero', function () {
    quote([])->assertOk()->assertExactJson(['data' => [
        'lines' => [], 'discounts' => [],
        'subtotal' => '0.00', 'discount' => '0.00', 'delivery' => '0.00', 'total' => '0.00',
    ]]);
});

it('rejects an unknown product code with a clear message', function () {
    quote(['R01', 'X99'])
        ->assertUnprocessable()
        ->assertJsonPath('errors', ['codes.1' => ['Unknown product code: X99.']]);
});

it('rejects invalid requests', function (array $body, string $field) {
    $this->postJson('/api/basket/quote', $body)->assertUnprocessable()->assertJsonValidationErrors($field);
})->with([
    'codes missing' => [[], 'codes'],
    'codes not a list' => [['codes' => 'R01'], 'codes'],
    'codes as an object, not a list' => [['codes' => ['a' => 'R01']], 'codes'],
    'a code that is not text' => [['codes' => [123]], 'codes.0'],
    'more than 100 items' => [['codes' => array_fill(0, 101, 'B01')], 'codes'],
]);

it('answers errors with JSON even when the client does not ask for JSON', function () {
    $this->post('/api/basket/quote', ['codes' => ['X99']])   // plain post(): no Accept: application/json
        ->assertUnprocessable()
        ->assertHeader('Content-Type', 'application/json')
        ->assertJsonPath('errors', ['codes.0' => ['Unknown product code: X99.']]);
});

// The business changes rules in the database; the next quote follows, with no code change.
it('follows the database when a delivery tier changes', function () {
    DeliveryTier::where('min_order_total', 0)->update(['cost' => '9.99']);

    quote(['B01'])->assertJsonPath('data.delivery', '9.99');
});

it('follows the database when the offer is switched off', function () {
    Offer::query()->update(['is_active' => false]);

    quote(['R01', 'R01'])->assertJsonPath('data.discount', '0.00')->assertJsonPath('data.total', '68.85');
});

it('follows the database when a new offer is added', function () {
    Offer::factory()->for(Product::where('code', 'G01')->sole())->create(['name' => 'Green: 2nd half price', 'discount_percent' => 50]);

    quote(['G01', 'G01'])->assertJsonPath('data.discounts.0.name', 'Green: 2nd half price')
        ->assertJsonPath('data.discount', '12.48');   // half of $24.95, the shopper's half rounded down
});

// An oversized list must be refused cheaply: checking every one of thousands of codes once ran PHP
// out of memory (60,000 codes → 500) and wrote a 1 MB log line.
it('refuses an oversized basket without checking every code', function () {
    $this->postJson('/api/basket/quote', ['codes' => array_fill(0, 20_000, 'X99')])
        ->assertUnprocessable()
        ->assertExactJson([
            'message' => 'A basket can hold at most 100 items.',
            'errors' => ['codes' => ['A basket can hold at most 100 items.']],
        ]);
});

// A product code is short: a huge "code" must be refused without being echoed back or logged.
it('refuses an overlong product code without repeating it', function () {
    $code = str_repeat('X', 10_000);

    $response = $this->postJson('/api/basket/quote', ['codes' => [$code]])->assertUnprocessable();

    expect($response->getContent())->not->toContain($code)
        ->and(strlen($response->getContent()))->toBeLessThan(500);
});
