<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Feature tests boot the Laravel application on a fresh in-memory SQLite database (phpunit.xml).
// Unit tests stay plain PHP: no application, no database.
pest()->extend(TestCase::class)->use(RefreshDatabase::class)->in('Feature');
