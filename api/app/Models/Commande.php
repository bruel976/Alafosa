<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\StatutCommande;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Commande extends Model
{
    use HasFactory;

    protected $table = 'commandes';

    protected $fillable = [
        'date_commande',
        'statut',
        'adresse_livraison',
        'montant_total',
        'frais_livraison',
        'client_id',
    ];

    protected function casts(): array
    {
        return [
            'statut' => StatutCommande::class,
            'montant_total' => 'decimal:2',
            'frais_livraison' => 'decimal:2',
            'date_commande' => 'datetime',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'client_id');
    }

    public function lignes(): HasMany
    {
        return $this->hasMany(LigneCommande::class, 'commande_id');
    }

    public function livraison(): HasOne
    {
        return $this->hasOne(Livraison::class, 'commande_id');
    }
}
