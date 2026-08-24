<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Commande\EstimationCommandeRequest;
use App\Http\Requests\Commande\IndexCommandeRequest;
use App\Http\Requests\Commande\StoreCommandeRequest;
use App\Http\Requests\Commande\UpdateStatutCommandeRequest;
use App\Http\Resources\CommandeResource;
use App\Models\Commande;
use App\Services\CommandeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class CommandeController extends Controller
{
    public function __construct(private readonly CommandeService $commandeService) {}

    public function estimation(EstimationCommandeRequest $request): JsonResponse
    {
        return response()->json(
            $this->commandeService->estimer($request->validated()),
        );
    }

    public function store(StoreCommandeRequest $request): JsonResponse
    {
        $client = $request->user();

        $commande = $this->commandeService->creer($request->validated(), $client);

        return response()->json([
            'message' => __('messages.commande_creee'),
            'commande' => CommandeResource::make($commande),
        ], Response::HTTP_CREATED);
    }

    public function index(IndexCommandeRequest $request): AnonymousResourceCollection
    {
        $client = $request->user();

        return CommandeResource::collection(
            $this->commandeService->listerPourClient($client, $request->integer('per_page')),
        );
    }

    public function show(Commande $commande): CommandeResource
    {
        Gate::authorize('view', $commande);

        return CommandeResource::make(
            $this->commandeService->chargerDetail($commande),
        );
    }

    public function updateStatut(UpdateStatutCommandeRequest $request, Commande $commande): JsonResponse
    {
        Gate::authorize('updateStatut', $commande);

        $acteur = $request->user();

        $commande = $this->commandeService->changerStatut($commande, $request->statutCible(), $acteur);

        return response()->json([
            'message' => __('messages.statut_mis_a_jour'),
            'commande' => CommandeResource::make($commande),
        ]);
    }
}
