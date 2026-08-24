<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Boutique\IndexCommandesBoutiqueRequest;
use App\Http\Requests\Boutique\ShowBoutiqueRequest;
use App\Http\Requests\Boutique\UpdateBoutiqueRequest;
use App\Http\Resources\BoutiqueResource;
use App\Http\Resources\CommandeVendeurResource;
use App\Http\Resources\ProduitResource;
use App\Models\Boutique;
use App\Models\Commande;
use App\Services\BoutiqueService;
use App\Services\CommandeBoutiqueService;
use App\Services\StatistiquesService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class BoutiqueController extends Controller
{
    public function __construct(
        private readonly BoutiqueService $boutiqueService,
        private readonly StatistiquesService $statistiquesService,
        private readonly CommandeBoutiqueService $commandeBoutiqueService,
    ) {}

    public function show(ShowBoutiqueRequest $request, Boutique $boutique): JsonResponse
    {
        $boutique = $this->boutiqueService->pourAffichagePublic($boutique);
        $produits = $this->boutiqueService->produitsDeLaBoutique($boutique, $request->perPage());

        return response()->json([
            'data' => BoutiqueResource::make($boutique),
            'produits' => ProduitResource::collection($produits)->response($request)->getData(true),
        ]);
    }

    public function updateMienne(UpdateBoutiqueRequest $request): JsonResponse
    {
        $vendeur = $request->user();

        $boutique = $this->boutiqueService->trouverBoutiqueDuVendeur($vendeur);

        Gate::authorize('update', $boutique);

        $boutique = $this->boutiqueService->mettreAJour($boutique, $request->validated());

        return response()->json([
            'message' => __('messages.boutique_mise_a_jour'),
            'data' => BoutiqueResource::make($boutique),
        ]);
    }

    public function statistiques(Request $request): JsonResponse
    {
        $vendeur = $request->user();

        $boutique = $this->boutiqueService->trouverBoutiqueDuVendeur($vendeur);

        return response()->json([
            'data' => $this->statistiquesService->pourBoutique($boutique),
        ]);
    }

    public function commandes(IndexCommandesBoutiqueRequest $request): AnonymousResourceCollection
    {
        $vendeur = $request->user();

        $boutique = $this->boutiqueService->trouverBoutiqueDuVendeur($vendeur);

        return CommandeVendeurResource::collectionPourBoutique(
            $boutique,
            $this->commandeBoutiqueService->lister($boutique, $request->filtres()),
        );
    }

    public function commande(Request $request, Commande $commande): CommandeVendeurResource
    {
        Gate::authorize('view', $commande);

        $vendeur = $request->user();

        $boutique = $this->boutiqueService->trouverBoutiqueDuVendeur($vendeur);

        return CommandeVendeurResource::pourBoutique(
            $boutique,
            $this->commandeBoutiqueService->chargerDetail($boutique, $commande),
        );
    }
}
