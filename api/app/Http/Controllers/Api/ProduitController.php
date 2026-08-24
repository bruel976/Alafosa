<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Produit\IndexProduitRequest;
use App\Http\Requests\Produit\StoreProduitRequest;
use App\Http\Requests\Produit\UpdateProduitRequest;
use App\Http\Resources\ProduitResource;
use App\Models\Produit;
use App\Services\ProduitService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class ProduitController extends Controller
{
    public function __construct(private readonly ProduitService $produits) {}

    public function index(IndexProduitRequest $request): AnonymousResourceCollection
    {
        return ProduitResource::collection($this->produits->index($request->filtres()));
    }

    public function show(Produit $produit): ProduitResource
    {
        return ProduitResource::make($this->produits->afficher($produit));
    }

    public function store(StoreProduitRequest $request): JsonResponse
    {
        $vendeur = $request->user();

        $produit = $this->produits->creer($vendeur, $request->validated());

        return ProduitResource::make($produit)
            ->response()
            ->setStatusCode(JsonResponse::HTTP_CREATED);
    }

    public function update(UpdateProduitRequest $request, Produit $produit): ProduitResource
    {
        Gate::authorize('update', $produit);

        return ProduitResource::make($this->produits->mettreAJour($produit, $request->validated()));
    }

    public function destroy(Produit $produit): JsonResponse
    {
        Gate::authorize('delete', $produit);

        $this->produits->supprimer($produit);

        return response()->json(['message' => __('messages.produit_supprime')]);
    }
}
