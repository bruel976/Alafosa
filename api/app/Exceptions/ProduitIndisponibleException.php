<?php

declare(strict_types=1);

namespace App\Exceptions;

use Symfony\Component\HttpFoundation\Response;

class ProduitIndisponibleException extends BusinessException
{
    protected string $translationKey = 'errors.produit_indisponible';

    protected int $statusCode = Response::HTTP_UNPROCESSABLE_ENTITY;

    public function __construct(int $produitId)
    {
        $this->translationReplacements = ['produit' => $produitId];

        $this->context = ['produit_id' => $produitId];

        parent::__construct(sprintf('Product %d is no longer available.', $produitId));
    }
}
