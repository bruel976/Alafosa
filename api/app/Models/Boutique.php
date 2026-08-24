<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Boutique extends Model
{
    use HasFactory;

    protected $table = 'boutiques';

    protected $fillable = [
        'nom_boutique',
        'description',
        'date_creation',
        'vendeur_id',
    ];

    protected function casts(): array
    {
        return [
            'date_creation' => 'datetime',
        ];
    }

    public function vendeur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'vendeur_id');
    }

    public function produits(): HasMany
    {
        return $this->hasMany(Produit::class, 'boutique_id');
    }
}
