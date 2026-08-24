<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Enums\Role;
use App\Exceptions\AccesRefuseException;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $utilisateur = $request->user();

        if ($utilisateur === null) {
            abort(Response::HTTP_UNAUTHORIZED, __('errors.non_authentifie'));
        }

        $autorises = array_map(
            static fn (string $role): Role => Role::from($role),
            $roles,
        );

        if (! in_array($utilisateur->role, $autorises, true)) {
            throw new AccesRefuseException;
        }

        return $next($request);
    }
}
