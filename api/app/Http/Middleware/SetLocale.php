<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    private const SUPPORTED = ['fr', 'en'];

    public function handle(Request $request, Closure $next): Response
    {
        $langue = $request->getPreferredLanguage(self::SUPPORTED);

        if ($langue !== null) {
            app()->setLocale($langue);
        }

        return $next($request);
    }
}
