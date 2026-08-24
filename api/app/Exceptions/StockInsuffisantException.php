<?php

declare(strict_types=1);

namespace App\Exceptions;

use App\Models\Produit;
use Symfony\Component\HttpFoundation\Response;

class StockInsuffisantException extends BusinessException
{
    protected string $translationKey = 'errors.stock_insuffisant';

    protected int $statusCode = Response::HTTP_UNPROCESSABLE_ENTITY;

    public function __construct(Produit $produit, int $quantiteDemandee)
    {
        $this->translationReplacements = [
            'produit' => $produit->nom,
            'disponible' => $produit->stock,
        ];

        $this->context = [
            'produit_id' => $produit->id,
            'stock_disponible' => $produit->stock,
            'quantite_demandee' => $quantiteDemandee,
        ];

        parent::__construct(sprintf(
            'Insufficient stock for product %d: %d requested, %d available.',
            $produit->id,
            $quantiteDemandee,
            $produit->stock,
        ));
    }
}
