<?php

use Tests\TestCase;

// Feature tests boot the Laravel application; unit tests stay plain PHP (no app, no database).
pest()->extend(TestCase::class)->in('Feature');
