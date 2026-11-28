<?php

it('reports the application as healthy', function () {
    $this->get('/up')->assertOk();
});

it('answers unknown API routes with JSON, not an HTML page', function () {
    $this->get('/api/does-not-exist')
        ->assertNotFound()
        ->assertHeader('Content-Type', 'application/json');
});
