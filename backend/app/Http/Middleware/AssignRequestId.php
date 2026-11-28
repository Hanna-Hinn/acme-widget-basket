<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

/**
 * Gives every API request an ID that appears in every log line and in the X-Request-Id response
 * header, so a failing call in the browser can be found in the server logs (docs/design/09-logging.md).
 */
final class AssignRequestId
{
    private const SLOW_REQUEST_MS = 500;

    public function handle(Request $request, Closure $next): Response
    {
        $id = $request->header('X-Request-Id');

        // Reuse the client's ID only if it is safe to write into a log line.
        if (! is_string($id) || preg_match('/^[A-Za-z0-9._-]{1,64}$/', $id) !== 1) {
            $id = (string) Str::uuid();
        }

        Log::withContext(['request_id' => $id]);
        $startedAt = hrtime(true);

        $response = $next($request);

        $durationMs = intdiv(hrtime(true) - $startedAt, 1_000_000);
        if ($durationMs > self::SLOW_REQUEST_MS) {
            Log::warning('request.slow', ['method' => $request->method(), 'path' => $request->path(), 'duration_ms' => $durationMs]);
        }

        $response->headers->set('X-Request-Id', $id);

        return $response;
    }
}
