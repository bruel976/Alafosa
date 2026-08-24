<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UtilisateurResource;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthController extends Controller
{
    public function __construct(private readonly AuthService $authService) {}

    public function register(RegisterRequest $request): JsonResponse
    {
        $resultat = $this->authService->inscrire($request->validated());

        return response()->json([
            'message' => __('messages.inscription_reussie'),
            'utilisateur' => UtilisateurResource::make($resultat['utilisateur']),
            'token' => $resultat['token'],
        ], Response::HTTP_CREATED);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $resultat = $this->authService->connecter($request->validated());

        return response()->json([
            'message' => __('messages.connexion_reussie'),
            'utilisateur' => UtilisateurResource::make($resultat['utilisateur']),
            'token' => $resultat['token'],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $utilisateur = $request->user();

        $this->authService->deconnecter($utilisateur);

        return response()->json([
            'message' => __('messages.deconnexion_reussie'),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $utilisateur = $request->user();

        $utilisateur = $this->authService->utilisateurConnecte($utilisateur);

        return response()->json([
            'utilisateur' => UtilisateurResource::make($utilisateur),
        ]);
    }
}
