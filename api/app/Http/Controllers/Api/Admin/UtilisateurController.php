<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexUtilisateurRequest;
use App\Http\Requests\Admin\UpdateUtilisateurRequest;
use App\Http\Resources\UtilisateurResource;
use App\Models\Utilisateur;
use App\Services\AdministrationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class UtilisateurController extends Controller
{
    public function __construct(private readonly AdministrationService $administrationService) {}

    public function index(IndexUtilisateurRequest $request): JsonResponse
    {
        $utilisateurs = $this->administrationService->lister($request->filtres());

        return UtilisateurResource::collection($utilisateurs)->response();
    }

    public function update(UpdateUtilisateurRequest $request, Utilisateur $utilisateur): JsonResponse
    {
        Gate::authorize('update', $utilisateur);

        $acteur = $request->user();

        $utilisateur = $this->administrationService->mettreAJour(
            $utilisateur,
            $request->validated(),
            $acteur,
        );

        return response()->json([
            'message' => __('messages.utilisateur_mis_a_jour'),
            'data' => UtilisateurResource::make($utilisateur),
        ]);
    }
}
