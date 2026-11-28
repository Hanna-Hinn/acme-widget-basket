<?php

use Illuminate\Support\Facades\Log;

beforeEach(fn () => $this->seed());

it('gives every API response a request ID', function () {
    $id = $this->getJson('/api/products')->assertOk()->headers->get('X-Request-Id');

    expect($id)->toMatch('/^[0-9a-f-]{36}$/');
});

it('keeps the request ID the client sent', function () {
    $this->getJson('/api/products', ['X-Request-Id' => 'abc-123'])
        ->assertHeader('X-Request-Id', 'abc-123');
});

it('replaces a request ID that is not safe to log', function () {
    $id = $this->getJson('/api/products', ['X-Request-Id' => "bad id\nwith a newline"])->headers->get('X-Request-Id');

    expect($id)->toMatch('/^[0-9a-f-]{36}$/');
});

it('logs every quote with its amounts', function () {
    Log::spy();

    $this->postJson('/api/basket/quote', ['codes' => ['R01', 'R01']])->assertOk();

    Log::shouldHaveReceived('info')->with('basket.quoted', Mockery::on(fn (array $context) => $context['codes'] === ['R01', 'R01']
        && $context['subtotal'] === '65.90'
        && $context['discounts'] === [['name' => 'Red Widget: buy one, get the second half price', 'amount' => '16.48']]
        && $context['discount'] === '16.48'
        && $context['delivery'] === '4.95'
        && $context['total'] === '54.37'
        && is_int($context['duration_ms'])));
});

it('logs rejected quotes', function () {
    Log::spy();

    $this->postJson('/api/basket/quote', ['codes' => ['X99']])->assertUnprocessable();

    Log::shouldHaveReceived('notice')->with('basket.rejected', Mockery::on(fn (array $context) => array_key_exists('codes.0', $context['errors'])));
});
